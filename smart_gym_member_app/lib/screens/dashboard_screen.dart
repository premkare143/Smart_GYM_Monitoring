import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/member_provider.dart';
import '../services/api_service.dart';
import '../theme/app_icons.dart';
import '../theme/app_tokens.dart';
import '../utils/constants.dart';
import 'diet_plan_screen.dart';
import 'membership_screen.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen>
    with WidgetsBindingObserver {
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
            content: Text('Great job! Today\'s workout marked as completed!'),
            backgroundColor: Colors.green,
          ),
        );
        await _fetchTodayWorkout();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to log completion: $e'),
            backgroundColor: Colors.red,
          ),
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
                    const Text(
                      'Past Workout Plans',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 18,
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.pop(ctx),
                    ),
                  ],
                ),
                const Divider(),
                ...plans.map((p) {
                  final plan = p as Map<String, dynamic>;
                  final version = plan['version'] ?? 1;
                  final status = plan['status'] ?? '-';
                  final isActive = plan['isActive'] == true;
                  final date = plan['approvedAt'] ?? plan['createdAt'] ?? '';
                  final dateStr = date.isNotEmpty
                      ? date.toString().split('T')[0]
                      : '';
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
                        '${isActive ? 'Current Plan (Active)' : 'Archived ($status)'} • $dateStr',
                        style: TextStyle(
                          color: isActive
                              ? Colors.green.shade700
                              : Colors.grey.shade700,
                          fontWeight: isActive
                              ? FontWeight.bold
                              : FontWeight.normal,
                        ),
                      ),
                      children: [
                        Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: weekly.map((d) {
                              final day = d as Map<String, dynamic>;
                              final exercises =
                                  (day['exercises'] as List<dynamic>?) ?? [];
                              return Padding(
                                padding: const EdgeInsets.only(bottom: 8),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '${day['day']} (${day['focus']})',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.bold,
                                        fontSize: 13,
                                        color: Colors.indigo,
                                      ),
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
        color: AppTokens.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusCard),
          side: const BorderSide(color: AppTokens.borderSubtle),
        ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: AppTokens.surfaceAlt,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(AppIcons.rest, color: AppTokens.charcoal, size: 22),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      '$day: Rest & Recovery Day',
                      style: const TextStyle(
                        fontFamily: AppTokens.fontFamily,
                        fontWeight: FontWeight.w600,
                        fontSize: 16,
                        color: AppTokens.textPrimary,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              const Text(
                'Take time to recover, stretch, and stay hydrated. Your muscles grow during rest!',
                style: TextStyle(
                  fontFamily: AppTokens.fontFamily,
                  fontSize: 14,
                  height: 1.45,
                  color: AppTokens.textMuted,
                ),
              ),
            ],
          ),
        ),
      );
    }

    return Card(
      color: AppTokens.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppTokens.radiusCard),
        side: BorderSide(
          color: isDone ? AppTokens.successBorder : AppTokens.borderSubtle,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: isDone ? AppTokens.successBg : AppTokens.charcoal,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Icon(
                          isDone ? AppIcons.done : AppIcons.workout,
                          color: isDone ? AppTokens.successText : AppTokens.accent,
                          size: 22,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Today\'s Workout: $day',
                              style: const TextStyle(
                                fontFamily: AppTokens.fontFamily,
                                fontWeight: FontWeight.w600,
                                fontSize: 16,
                                color: AppTokens.textPrimary,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Focus: $focus',
                              style: TextStyle(
                                fontFamily: AppTokens.fontFamily,
                                fontWeight: FontWeight.w500,
                                fontSize: 13,
                                color: isDone ? AppTokens.successText : AppTokens.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                if (isDone)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: AppTokens.successBg,
                      borderRadius: BorderRadius.circular(AppTokens.radiusPill),
                      border: Border.all(color: AppTokens.successBorder),
                    ),
                    child: const Text(
                      'Completed',
                      style: TextStyle(
                        fontFamily: AppTokens.fontFamily,
                        color: AppTokens.successText,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
              ],
            ),
            const Divider(height: 24),
            if (exercises.isEmpty)
              const Text('No exercises scheduled for today.')
            else
              ...exercises.map((e) {
                final ex = e as Map<String, dynamic>;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 6,
                        height: 6,
                        margin: const EdgeInsets.only(top: 7, right: 10),
                        decoration: const BoxDecoration(
                          color: AppTokens.accentTextLight,
                          shape: BoxShape.circle,
                        ),
                      ),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${ex['name']} — ${ex['sets']} sets × ${ex['reps']} reps (${ex['restSeconds'] ?? 60}s rest)',
                              style: const TextStyle(
                                fontFamily: AppTokens.fontFamily,
                                fontWeight: FontWeight.w600,
                                fontSize: 14,
                                color: AppTokens.textPrimary,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Wrap(
                              spacing: 8,
                              runSpacing: 4,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 8,
                                    vertical: 3,
                                  ),
                                  decoration: BoxDecoration(
                                    color: AppTokens.surfaceAlt,
                                    borderRadius: BorderRadius.circular(AppTokens.radiusPill),
                                  ),
                                  child: Text(
                                    _formatEquipment(ex['equipment']),
                                    style: const TextStyle(
                                      fontFamily: AppTokens.fontFamily,
                                      fontSize: 12,
                                      fontWeight: FontWeight.w500,
                                      color: AppTokens.textMuted,
                                    ),
                                  ),
                                ),
                                if (ex['notes'] != null &&
                                    ex['notes'].toString().isNotEmpty)
                                  Text(
                                    'Guidance: ${ex['notes']}',
                                    style: const TextStyle(
                                      fontFamily: AppTokens.fontFamily,
                                      fontSize: 12,
                                      color: AppTokens.textMuted,
                                    ),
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
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  icon: _markingDone
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Icon(Icons.check),
                  label: Text(
                    _markingDone
                        ? 'Logging completion...'
                        : 'Mark Today\'s Workout as Done',
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 14,
                    ),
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
    String selectedKind = 'Change current plan';
    final kinds = [
      'New plan',
      'Change current plan',
      'My goal or health changed',
    ];
    bool submitting = false;

    await showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Request New Workout Plan'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Let your personal trainer know your request type and reason.',
                style: TextStyle(fontSize: 13, color: Colors.black87),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: selectedKind,
                decoration: const InputDecoration(
                  labelText: 'Request Type',
                  border: OutlineInputBorder(),
                  contentPadding: EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 8,
                  ),
                ),
                items: kinds
                    .map(
                      (k) => DropdownMenuItem(
                        value: k,
                        child: Text(k, style: const TextStyle(fontSize: 13)),
                      ),
                    )
                    .toList(),
                onChanged: (val) {
                  if (val != null) setDialogState(() => selectedKind = val);
                },
              ),
              const SizedBox(height: 12),
              TextField(
                controller: controller,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Note / Reason',
                  hintText:
                      'Enter reason or specific guidance for your trainer...',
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
                      final messenger = ScaffoldMessenger.of(context);
                      final nav = Navigator.of(ctx);
                      setDialogState(() => submitting = true);
                      try {
                        await ApiService.createPlanRequest(
                          kind: selectedKind,
                          note: reason,
                        );
                        nav.pop();
                        messenger.showSnackBar(
                          const SnackBar(
                            content: Text(
                              'Workout plan request sent to your trainer! Your trainer can now generate your plan.',
                            ),
                            backgroundColor: Colors.green,
                          ),
                        );
                        _refreshAll();
                      } catch (e) {
                        setDialogState(() => submitting = false);
                        messenger.showSnackBar(
                          SnackBar(
                            content: Text(e.toString()),
                            backgroundColor: Colors.red,
                          ),
                        );
                      }
                    },
              child: submitting
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text('Submit Request'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _showPlanRequestsSheet(BuildContext context) async {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (ctx) => FutureBuilder<Map<String, dynamic>>(
        future: ApiService.getMyPlanRequests(),
        builder: (ctx, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const SizedBox(
              height: 200,
              child: Center(child: CircularProgressIndicator()),
            );
          }
          if (snapshot.hasError) {
            return SizedBox(
              height: 200,
              child: Center(child: Text('Error: ${snapshot.error}')),
            );
          }
          final requests = (snapshot.data?['requests'] as List<dynamic>?) ?? [];
          if (requests.isEmpty) {
            return const SizedBox(
              height: 180,
              child: Center(child: Text('No workout plan requests found.')),
            );
          }
          return Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'My Plan Requests',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
                ),
                const SizedBox(height: 12),
                Flexible(
                  child: ListView.separated(
                    shrinkWrap: true,
                    itemCount: requests.length,
                    separatorBuilder: (context, index) =>
                        const Divider(height: 1),
                    itemBuilder: (ctx, idx) {
                      final r = requests[idx] as Map<String, dynamic>;
                      final status = r['status'] ?? 'Open';
                      final isOpen = status == 'Open' || status == 'open';
                      final isCompleted =
                          status == 'Completed' || status == 'completed';
                      return ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text(
                          r['kind'] ?? 'Plan Request',
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                        subtitle: Text(
                          '${r['note']?.toString().isNotEmpty == true ? "${r['note']}\n" : ""}Requested: ${r['requestedAt'] != null ? DateTime.tryParse(r['requestedAt'].toString())?.toLocal().toString().split(".")[0] : "-"}',
                        ),
                        trailing: Chip(
                          label: Text(
                            status,
                            style: TextStyle(
                              color: isOpen
                                  ? Colors.blue.shade900
                                  : (isCompleted
                                        ? Colors.green.shade900
                                        : Colors.grey.shade800),
                              fontWeight: FontWeight.bold,
                              fontSize: 11,
                            ),
                          ),
                          backgroundColor: isOpen
                              ? Colors.blue.shade50
                              : (isCompleted
                                    ? Colors.green.shade50
                                    : Colors.grey.shade200),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          );
        },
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
    final assignmentStatus = member?['assignmentStatus']?.toString() ?? '-';
    final assignedTrainer = member?['assignedTrainer'] is Map<String, dynamic>
        ? member!['assignedTrainer'] as Map<String, dynamic>
        : null;

    return Scaffold(
      appBar: AppBar(
        title: const Row(
          children: [
            BrandMarkIcon(size: 30),
            SizedBox(width: 10),
            Text('Smart Gym'),
          ],
        ),
        actions: [
          Semantics(
            label: 'Refresh dashboard',
            button: true,
            child: IconButton(
              icon: const Icon(AppIcons.refresh),
              tooltip: 'Refresh Dashboard',
              onPressed: () => context.read<MemberProvider>().fetchDashboard(),
            ),
          ),
          Semantics(
            label: 'Logout',
            button: true,
            child: IconButton(
              icon: const Icon(AppIcons.logout),
              tooltip: 'Logout',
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
                  Text(
                    'Welcome, ${member?['name'] ?? ''}',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 16),
                  _buildTodayWorkoutCard(),
                  const SizedBox(height: 16),
                  const Text(
                    'Assignment Status:',
                    style: TextStyle(fontWeight: FontWeight.bold),
                  ),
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
                                'Personal Trainer: ${_name(assignedTrainer)}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 14,
                                ),
                              ),
                            ],
                          ),
                          if (assignedTrainer != null) ...[
                            const SizedBox(height: 6),
                            Text(
                              'Specialization: ${assignedTrainer['specialization'] ?? 'General'}',
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                color: Colors.indigo,
                              ),
                            ),
                            if (assignedTrainer['qualification'] != null &&
                                assignedTrainer['qualification']
                                    .toString()
                                    .isNotEmpty)
                              Text(
                                'Certification: ${assignedTrainer['qualification']}',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.grey.shade800,
                                ),
                              ),
                            if (assignedTrainer['experience'] != null)
                              Text(
                                'Experience: ${assignedTrainer['experience']} Years',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.grey.shade700,
                                ),
                              ),
                            if (assignedTrainer['availability'] != null)
                              Text(
                                'Working Hours: ${assignedTrainer['availability']}',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.blueGrey.shade800,
                                ),
                              ),
                            if (assignedTrainer['mobile'] != null)
                              Text(
                                'Contact: ${assignedTrainer['mobile']}',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.green.shade800,
                                ),
                              ),
                          ],
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Workout Plan:',
                    style: TextStyle(fontWeight: FontWeight.bold),
                  ),
                  Text(_planStatus(workoutPlan)),
                  const SizedBox(height: 8),
                  const Text(
                    'Diet Plan:',
                    style: TextStyle(fontWeight: FontWeight.bold),
                  ),
                  Text(_planStatus(dietPlan)),
                  const SizedBox(height: 8),
                  Card(
                    elevation: 1,
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Diet Plan & Requests',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 15,
                            ),
                          ),
                          const SizedBox(height: 6),
                          if (member?['assignedDietitian'] == null)
                            const Text('Dietitian not assigned yet.')
                          else
                            Wrap(
                              spacing: 8,
                              children: [
                                ElevatedButton(
                                  onPressed: () {
                                    Navigator.push(
                                      context,
                                      MaterialPageRoute(
                                        builder: (_) => const DietPlanScreen(),
                                      ),
                                    ).then((_) => _refreshAll());
                                  },
                                  child: const Text(
                                    'Request diet plan / View Diet',
                                  ),
                                ),
                                OutlinedButton(
                                  onPressed: () {
                                    Navigator.push(
                                      context,
                                      MaterialPageRoute(
                                        builder: (_) =>
                                            const MembershipScreen(),
                                      ),
                                    ).then((_) => _refreshAll());
                                  },
                                  child: const Text('Membership & Payments'),
                                ),
                              ],
                            ),
                        ],
                      ),
                    ),
                  ),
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
                              const Icon(
                                Icons.fitness_center,
                                color: Colors.blue,
                              ),
                              const SizedBox(width: 8),
                              const Text(
                                'Trainer Workout Plan (Mon – Sat)',
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 15,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'Trainer: ${_name(member?['assignedTrainer'] as Map<String, dynamic>?)}',
                          ),
                          const SizedBox(height: 10),
                          ElevatedButton.icon(
                            onPressed: () async {
                              await Navigator.pushNamed(
                                context,
                                AppRoutes.recommendations,
                              );
                              _refreshAll();
                            },
                            icon: const Icon(Icons.calendar_month, size: 18),
                            label: const Text(
                              'View Weekly Routine (Mon – Sat)',
                            ),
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
                            onPressed: () =>
                                _showWorkoutPlanChangeDialog(context),
                            icon: const Icon(Icons.edit_calendar, size: 18),
                            label: const Text('Request new workout plan'),
                          ),
                          const SizedBox(height: 6),
                          OutlinedButton.icon(
                            onPressed: () => _showPlanRequestsSheet(context),
                            icon: const Icon(Icons.list_alt, size: 18),
                            label: const Text('My plan requests'),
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
