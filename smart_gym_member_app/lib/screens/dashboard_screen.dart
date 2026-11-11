import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/member_provider.dart';
import '../services/api_service.dart';
import '../utils/constants.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> with WidgetsBindingObserver {
  Map<String, dynamic>? _todayWorkout;
  bool _loadingToday = false;
  bool _markingDone = false;

  String _formatEquipment(dynamic eq) {
    if (eq == null) return 'No equipment';
    if (eq is List) {
      if (eq.isEmpty) return 'No equipment';
      return eq.map((e) => e.toString()).join(', ');
    }
    final s = eq.toString().trim();
    return s.isEmpty ? 'No equipment' : s;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _refreshAll();
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _refreshAll();
    }
  }

  Future<void> _refreshAll() async {
    if (!mounted) return;
    context.read<MemberProvider>().fetchDashboard();
    await _fetchTodayWorkout();
  }

  Future<void> _fetchTodayWorkout() async {
    setState(() => _loadingToday = true);
    try {
      final res = await ApiService.getTodayWorkout();
      if (mounted) {
        setState(() {
          _todayWorkout = res;
          _loadingToday = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loadingToday = false);
    }
  }

  Future<void> _markTodayDone() async {
    if (_todayWorkout == null || _todayWorkout!['planId'] == null) return;
    setState(() => _markingDone = true);
    try {
      await ApiService.markTodayWorkoutDone(
        planId: _todayWorkout!['planId'],
        dateString: _todayWorkout!['dateString'],
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Great job! Today\'s workout marked as completed! 🎉'),
            backgroundColor: Colors.green,
          ),
        );
        await _fetchTodayWorkout();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to log completion: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) setState(() => _markingDone = false);
    }
  }

  Future<void> _showPastPlansHistory(BuildContext context) async {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.7,
        maxChildSize: 0.95,
        minChildSize: 0.4,
        expand: false,
        builder: (ctx, scrollController) => FutureBuilder<Map<String, dynamic>>(
          future: ApiService.getWorkoutPlanHistory(),
          builder: (ctx, snap) {
            if (snap.connectionState == ConnectionState.waiting) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snap.hasError) {
              return Center(child: Text('Error: ${snap.error}'));
            }
            final plans = (snap.data?['plans'] as List<dynamic>?) ?? [];
            if (plans.isEmpty) {
              return const Center(child: Text('No plan history recorded yet.'));
            }
            return ListView(
              controller: scrollController,
              padding: const EdgeInsets.all(16),
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Past Workout Plans', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
                    IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
                  ],
                ),
                const Divider(),
                ...plans.map((p) {
                  final plan = p as Map<String, dynamic>;
                  final version = plan['version'] ?? 1;
                  final status = plan['status'] ?? '-';
                  final isActive = plan['isActive'] == true;
                  final date = plan['approvedAt'] ?? plan['createdAt'] ?? '';
                  final dateStr = date.isNotEmpty ? date.toString().split('T')[0] : '';
                  final splitType = plan['splitType'] ?? 'Routine';
                  final weekly = (plan['weeklyPlan'] as List<dynamic>?) ?? [];

                  return Card(
                    margin: const EdgeInsets.only(bottom: 12),
                    child: ExpansionTile(
                      title: Text(
                        'Plan v$version — $splitType',
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                      subtitle: Text(
                        '${isActive ? 'Current Plan (Active)' : 'Archived'} • $dateStr',
                        style: TextStyle(
                          color: isActive ? Colors.green.shade700 : Colors.grey.shade700,
                          fontWeight: isActive ? FontWeight.bold : FontWeight.normal,
                        ),
                      ),
                      children: [
                        Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: weekly.map((d) {
                              final day = d as Map<String, dynamic>;
                              final exercises = (day['exercises'] as List<dynamic>?) ?? [];
                              return Padding(
                                padding: const EdgeInsets.only(bottom: 8),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '${day['day']} (${day['focus']})',
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.indigo),
                                    ),
                                    ...exercises.map((e) {
                                      final ex = e as Map<String, dynamic>;
                                      return Text(
                                        '  • ${ex['name']} — ${ex['sets']}x${ex['reps']} [${_formatEquipment(ex['equipment'])}]',
                                        style: const TextStyle(fontSize: 12),
                                      );
                                    }),
                                  ],
                                ),
                              );
                            }).toList(),
                          ),
                        ),
                      ],
                    ),
                  );
                }),
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _buildTodayWorkoutCard() {
    if (_loadingToday) {
      return const Card(
        child: Padding(
          padding: EdgeInsets.all(16),
          child: Center(child: CircularProgressIndicator()),
        ),
      );
    }
    if (_todayWorkout == null) {
      return const SizedBox.shrink();
    }

    final isRestDay = _todayWorkout!['isRestDay'] == true;
    final isDone = _todayWorkout!['isDone'] == true;
    final day = _todayWorkout!['day'] ?? 'Today';
    final focus = _todayWorkout!['focus'] ?? 'Workout';
    final exercises = (_todayWorkout!['exercises'] as List<dynamic>?) ?? [];

    if (isRestDay) {
      return Card(
        elevation: 2,
        color: Colors.blueGrey.shade50,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
          side: BorderSide(color: Colors.blueGrey.shade200),
        ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.hotel, color: Colors.blueGrey, size: 28),
                  const SizedBox(width: 10),
                  Text(
                    '$day: Rest & Recovery Day',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              const Text(
                'Take time to recover, stretch, and stay hydrated. Your muscles grow during rest!',
                style: TextStyle(fontSize: 13, color: Colors.black87),
              ),
            ],
          ),
        ),
      );
    }

    return Card(
      elevation: 2,
      color: isDone ? Colors.green.shade50 : Colors.indigo.shade50,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(10),
        side: BorderSide(color: isDone ? Colors.green.shade300 : Colors.indigo.shade200),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(
                      isDone ? Icons.check_circle : Icons.fitness_center,
                      color: isDone ? Colors.green : Colors.indigo,
                      size: 26,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'Today\'s Workout: $day',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                    ),
                  ],
                ),
                if (isDone)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.green,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Text(
                      'Completed ✓',
                      style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              'Focus: $focus',
              style: TextStyle(
                fontWeight: FontWeight.w600,
                fontSize: 14,
                color: isDone ? Colors.green.shade900 : Colors.indigo.shade900,
              ),
            ),
            const Divider(height: 18),
            if (exercises.isEmpty)
              const Text('No exercises scheduled for today.')
            else
              ...exercises.map((e) {
                final ex = e as Map<String, dynamic>;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('• ', style: TextStyle(fontWeight: FontWeight.bold)),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${ex['name']} — ${ex['sets']} sets × ${ex['reps']} reps (${ex['restSeconds'] ?? 60}s rest)',
                              style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                            ),
                            const SizedBox(height: 2),
                            Wrap(
                              spacing: 6,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: Colors.blue.shade100,
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                  child: Text(
                                    _formatEquipment(ex['equipment']),
                                    style: TextStyle(fontSize: 11, color: Colors.blue.shade900),
                                  ),
                                ),
                                if (ex['notes'] != null && ex['notes'].toString().isNotEmpty)
                                  Text(
                                    'Guidance: ${ex['notes']}',
                                    style: TextStyle(fontSize: 11, color: Colors.grey.shade700, fontStyle: FontStyle.italic),
                                  ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              }),
            const SizedBox(height: 8),
            if (!isDone)
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: _markingDone ? null : _markTodayDone,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green.shade700,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                  icon: _markingDone
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                        )
                      : const Icon(Icons.check),
                  label: Text(
                    _markingDone ? 'Logging completion...' : '✓ Mark Today\'s Workout as Done',
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  String _name(Map<String, dynamic>? p) {
    if (p == null) return 'Not assigned';
    return '${p['name'] ?? ''} ${p['surname'] ?? ''}'.trim();
  }

  String _planStatus(Map<String, dynamic>? plan) {
    if (plan == null) return 'No plan yet';
    return 'Status: ${plan['status'] ?? '-'}';
  }

  Future<void> _showWorkoutPlanChangeDialog(BuildContext context) async {
    final controller = TextEditingController();
    bool submitting = false;

    await showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Request Workout Plan Change'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Let your personal trainer know why you need a new routine (e.g. injury recovery, new goal, routine too difficult, or want fresh exercise variations).',
                style: TextStyle(fontSize: 13, color: Colors.black87),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: controller,
                maxLines: 3,
                decoration: const InputDecoration(
                  hintText: 'Enter reason for plan change...',
                  border: OutlineInputBorder(),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: submitting ? null : () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: submitting
                  ? null
                  : () async {
                      final reason = controller.text.trim();
                      if (reason.isEmpty) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Please enter a reason')),
                        );
                        return;
                      }
                      final messenger = ScaffoldMessenger.of(context);
                      final nav = Navigator.of(ctx);
                      setDialogState(() => submitting = true);
                      try {
                        await ApiService.createWorkoutPlanChangeRequest(reason);
                        nav.pop();
                        messenger.showSnackBar(
                          const SnackBar(
                            content: Text(
                              'Workout plan change request sent to your trainer! Your trainer will generate a new routine.',
                            ),
                            backgroundColor: Colors.green,
                          ),
                        );
                      } catch (e) {
                        setDialogState(() => submitting = false);
                        messenger.showSnackBar(
                          SnackBar(content: Text(e.toString()), backgroundColor: Colors.red),
                        );
                      }
                    },
              child: submitting
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                    )
                  : const Text('Submit Request'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final mp = context.watch<MemberProvider>();

    final dashboard = mp.dashboard;
    final member = dashboard?['member'] as Map<String, dynamic>?;
    final workoutPlan = dashboard?['workoutPlan'] as Map<String, dynamic>?;
    final dietPlan = dashboard?['dietPlan'] as Map<String, dynamic>?;
    final assignmentStatus = member?['assignmentStatus'] ?? '-';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Dashboard'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            tooltip: 'Refresh Dashboard',
            onPressed: () => context.read<MemberProvider>().fetchDashboard(),
          ),
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              final nav = Navigator.of(context);
              context.read<MemberProvider>().reset();
              await auth.logout();
              if (!mounted) return;
              nav.pushReplacementNamed(AppRoutes.login);
            },
          ),
        ],
      ),
      body: mp.loading
          ? const Center(child: CircularProgressIndicator())
          : mp.error != null
              ? Center(child: Text('Error: ${mp.error}'))
              : RefreshIndicator(
                  onRefresh: () async {
                    await mp.fetchDashboard();
                    await _fetchTodayWorkout();
                  },
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      Text('Welcome, ${member?['name'] ?? ''}',
                          style: Theme.of(context).textTheme.titleLarge),
                      const SizedBox(height: 16),
                      _buildTodayWorkoutCard(),
                      const SizedBox(height: 16),
                      const Text('Assignment Status:',
                          style: TextStyle(fontWeight: FontWeight.bold)),
                      Text(assignmentStatus),
                      const Divider(height: 24),
                      Card(
                        elevation: 1,
                        color: Colors.grey.shade50,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                          side: BorderSide(color: Colors.grey.shade300),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  const Icon(Icons.person, color: Colors.indigo),
                                  const SizedBox(width: 8),
                                  Text(
                                    'Personal Trainer: ${_name(member?['assignedTrainer'] as Map<String, dynamic>?)}',
                                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                                  ),
                                ],
                              ),
                              if (member?['assignedTrainer'] != null) ...[
                                const SizedBox(height: 6),
                                Text(
                                  'Specialization: ${(member!['assignedTrainer'] as Map)['specialization'] ?? 'General'}',
                                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Colors.indigo),
                                ),
                                if ((member['assignedTrainer'] as Map)['qualification'] != null &&
                                    (member['assignedTrainer'] as Map)['qualification'].toString().isNotEmpty)
                                  Text(
                                    'Certification: ${(member['assignedTrainer'] as Map)['qualification']}',
                                    style: TextStyle(fontSize: 12, color: Colors.grey.shade800),
                                  ),
                                if ((member['assignedTrainer'] as Map)['experience'] != null)
                                  Text(
                                    'Experience: ${(member['assignedTrainer'] as Map)['experience']} Years',
                                    style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
                                  ),
                                if ((member['assignedTrainer'] as Map)['availability'] != null)
                                  Text(
                                    'Working Hours: ${(member['assignedTrainer'] as Map)['availability']}',
                                    style: TextStyle(fontSize: 12, color: Colors.blueGrey.shade800),
                                  ),
                                if ((member['assignedTrainer'] as Map)['mobile'] != null)
                                  Text(
                                    'Contact: ${(member['assignedTrainer'] as Map)['mobile']}',
                                    style: TextStyle(fontSize: 12, color: Colors.green.shade800),
                                  ),
                              ],
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      const Text('Workout Plan:',
                          style: TextStyle(fontWeight: FontWeight.bold)),
                      Text(_planStatus(workoutPlan)),
                      const SizedBox(height: 8),
                      const Text('Diet Plan:',
                          style: TextStyle(fontWeight: FontWeight.bold)),
                      Text(_planStatus(dietPlan)),
                      const Divider(height: 24),
                      Card(
                        elevation: 1,
                        color: Colors.blue.shade50,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                          side: BorderSide(color: Colors.blue.shade200),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  const Icon(Icons.fitness_center,
                                      color: Colors.blue),
                                  const SizedBox(width: 8),
                                  const Text(
                                    'Trainer Workout Plan (Mon – Sat)',
                                    style: TextStyle(
                                        fontWeight: FontWeight.bold,
                                        fontSize: 15),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Text('Trainer: ${_name(member?['assignedTrainer'] as Map<String, dynamic>?)}'),
                              const SizedBox(height: 10),
                              ElevatedButton.icon(
                                onPressed: () async {
                                  await Navigator.pushNamed(
                                      context, AppRoutes.recommendations);
                                  _refreshAll();
                                },
                                icon: const Icon(Icons.calendar_month, size: 18),
                                label: const Text('View Weekly Routine (Mon – Sat)'),
                              ),
                              const SizedBox(height: 6),
                              ElevatedButton.icon(
                                onPressed: () => _showPastPlansHistory(context),
                                icon: const Icon(Icons.history, size: 18),
                                label: const Text('Past Plans History'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: Colors.blueGrey.shade700,
                                  foregroundColor: Colors.white,
                                ),
                              ),
                              const SizedBox(height: 6),
                              OutlinedButton.icon(
                                onPressed: () => _showWorkoutPlanChangeDialog(context),
                                icon: const Icon(Icons.edit_calendar, size: 18),
                                label: const Text('Request Workout Plan Change'),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      ElevatedButton(
                        onPressed: () =>
                            Navigator.pushNamed(context, AppRoutes.personalInfo),
                        child: const Text('Edit My Profile & Health Details'),
                      ),
                      const SizedBox(height: 8),
                      ElevatedButton(
                        onPressed: () =>
                            Navigator.pushNamed(context, AppRoutes.changeRequest),
                        child: const Text('Request Trainer Change'),
                      ),
                    ],
                  ),
                ),
    );
  }
}
