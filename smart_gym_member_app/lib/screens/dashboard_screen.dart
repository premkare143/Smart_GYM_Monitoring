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
import 'streak_screen.dart';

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
  final Map<String, String> _exerciseRatings = {};

  Future<void> _rateExercise(Map<String, dynamic> ex, String rating) async {
    final exId = (ex['exerciseId'] ?? ex['name'] ?? '').toString();
    if (exId.isEmpty) return;
    setState(() => _exerciseRatings[exId] = rating);
    try {
      await ApiService.post('/progression/members/me/exercise-rating', {
        'exerciseId': exId,
        'exerciseName': ex['name'] ?? '',
        'rating': rating,
        'planId': _todayWorkout?['planId'],
      });
    } catch (_) {}
  }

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
                    child: const Icon(
                      AppIcons.rest,
                      color: AppTokens.charcoal,
                      size: 22,
                    ),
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
                          color: isDone
                              ? AppTokens.successBg
                              : AppTokens.charcoal,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Icon(
                          isDone ? AppIcons.done : AppIcons.workout,
                          color: isDone
                              ? AppTokens.successText
                              : AppTokens.accent,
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
                                color: isDone
                                    ? AppTokens.successText
                                    : AppTokens.textMuted,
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
                                    borderRadius: BorderRadius.circular(
                                      AppTokens.radiusPill,
                                    ),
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
                            const SizedBox(height: 6),
                            Wrap(
                              spacing: 6,
                              runSpacing: 4,
                              children: [
                                ['too_easy', 'Too easy'],
                                ['just_right', 'Just right'],
                                ['too_hard', 'Too hard'],
                              ].map((opt) {
                                final exId = (ex['exerciseId'] ?? ex['name'] ?? '').toString();
                                final selected = _exerciseRatings[exId] == opt[0];
                                return ChoiceChip(
                                  label: Text(
                                    opt[1],
                                    style: const TextStyle(fontSize: 11),
                                  ),
                                  selected: selected,
                                  visualDensity: VisualDensity.compact,
                                  materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                  onSelected: (_) => _rateExercise(ex, opt[0]),
                                );
                              }).toList(),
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
                padding: const EdgeInsets.fromLTRB(16, 20, 16, 28),
                children: [
                  // ── 1. Clean Greeting Header ──
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Welcome, ${member?['name'] ?? ''}',
                              style: const TextStyle(
                                fontFamily: AppTokens.fontFamily,
                                fontSize: 22,
                                fontWeight: FontWeight.w600,
                                color: AppTokens.textPrimary,
                                letterSpacing: -0.3,
                              ),
                            ),
                            const SizedBox(height: 2),
                            const Text(
                              'Your daily training overview',
                              style: TextStyle(
                                fontFamily: AppTokens.fontFamily,
                                fontSize: 14,
                                color: AppTokens.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: assignmentStatus.toLowerCase() == 'active'
                              ? AppTokens.successBg
                              : AppTokens.pendingBg,
                          borderRadius: BorderRadius.circular(
                            AppTokens.radiusPill,
                          ),
                          border: Border.all(
                            color: assignmentStatus.toLowerCase() == 'active'
                                ? AppTokens.successBorder
                                : AppTokens.pendingBorder,
                          ),
                        ),
                        child: Text(
                          assignmentStatus,
                          style: TextStyle(
                            fontFamily: AppTokens.fontFamily,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: assignmentStatus.toLowerCase() == 'active'
                                ? AppTokens.successText
                                : AppTokens.pendingText,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),

                  // ── 2. Focal Hero: Today's Workout ──
                  _buildTodayWorkoutCard(),
                  const SizedBox(height: 24),

                  // ── 3. Quick Access Grid (2×2 clean tiles) ──
                  const Text(
                    'Quick access',
                    style: TextStyle(
                      fontFamily: AppTokens.fontFamily,
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: AppTokens.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: _QuickTile(
                          icon: AppIcons.calendar,
                          title: 'Weekly routine',
                          subtitle: 'Mon – Sat plan',
                          onTap: () async {
                            await Navigator.pushNamed(
                              context,
                              AppRoutes.recommendations,
                            );
                            _refreshAll();
                          },
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _QuickTile(
                          icon: AppIcons.diet,
                          title: 'Diet plan',
                          subtitle: member?['assignedDietitian'] == null
                              ? 'Not assigned'
                              : _planStatus(dietPlan),
                          onTap: member?['assignedDietitian'] == null
                              ? null
                              : () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder: (_) => const DietPlanScreen(),
                                    ),
                                  ).then((_) => _refreshAll());
                                },
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: _QuickTile(
                          icon: AppIcons.membership,
                          title: 'Membership',
                          subtitle: 'Plan & payments',
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => const MembershipScreen(),
                              ),
                            ).then((_) => _refreshAll());
                          },
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _QuickTile(
                          icon: AppIcons.history,
                          title: 'Past plans',
                          subtitle: 'View history',
                          onTap: () => _showPastPlansHistory(context),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // ── 4. Your Team & Plan Status (single clean grouped card) ──
                  const Text(
                    'Your team',
                    style: TextStyle(
                      fontFamily: AppTokens.fontFamily,
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: AppTokens.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Card(
                    margin: EdgeInsets.zero,
                    child: Column(
                      children: [
                        ListTile(
                          leading: Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: AppTokens.surfaceAlt,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: const Icon(
                              AppIcons.trainer,
                              color: AppTokens.charcoal,
                              size: 20,
                            ),
                          ),
                          title: Text(
                            _name(assignedTrainer),
                            style: const TextStyle(
                              fontWeight: FontWeight.w600,
                              fontSize: 15,
                            ),
                          ),
                          subtitle: Text(
                            assignedTrainer == null
                                ? 'No trainer assigned'
                                : [
                                    assignedTrainer['specialization'] ??
                                        'Personal Trainer',
                                    if (assignedTrainer['experience'] != null)
                                      '${assignedTrainer['experience']} yrs',
                                    if (assignedTrainer['availability'] != null)
                                      '${assignedTrainer['availability']}',
                                  ].join(' · '),
                            style: const TextStyle(
                              fontSize: 13,
                              color: AppTokens.textMuted,
                            ),
                          ),
                        ),
                        const Divider(height: 1, indent: 68),
                        ListTile(
                          leading: Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: AppTokens.surfaceAlt,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: const Icon(
                              AppIcons.diet,
                              color: AppTokens.charcoal,
                              size: 20,
                            ),
                          ),
                          title: Text(
                            member?['assignedDietitian'] is Map<String, dynamic>
                                ? _name(
                                    member!['assignedDietitian']
                                        as Map<String, dynamic>,
                                  )
                                : 'Not assigned yet',
                            style: const TextStyle(
                              fontWeight: FontWeight.w600,
                              fontSize: 15,
                            ),
                          ),
                          subtitle: const Text(
                            'Dietitian',
                            style: TextStyle(
                              fontSize: 13,
                              color: AppTokens.textMuted,
                            ),
                          ),
                        ),
                        const Divider(height: 1),
                        Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 12,
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text(
                                      'Workout plan',
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: AppTokens.textMuted,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      _planStatus(workoutPlan),
                                      style: const TextStyle(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w600,
                                        color: AppTokens.textPrimary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text(
                                      'Diet plan',
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: AppTokens.textMuted,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      _planStatus(dietPlan),
                                      style: const TextStyle(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w600,
                                        color: AppTokens.textPrimary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  // ── 5. Requests & Account (native Android grouped menu) ──
                  const Text(
                    'Requests & account',
                    style: TextStyle(
                      fontFamily: AppTokens.fontFamily,
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: AppTokens.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Card(
                    margin: EdgeInsets.zero,
                    child: Column(
                      children: [
                        ListTile(
                          leading: const Icon(AppIcons.streak, size: 22),
                          title: const Text(
                            'Workout streak & attendance',
                            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w500),
                          ),
                          trailing: const Icon(AppIcons.chevronRight, size: 20),
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => const StreakScreen(),
                            ),
                          ).then((_) => _refreshAll()),
                        ),
                        const Divider(height: 1, indent: 56),
                        ListTile(
                          leading: const Icon(AppIcons.workout, size: 22),
                          title: const Text(
                            'Request new workout plan',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          trailing: const Icon(AppIcons.chevronRight, size: 20),
                          onTap: () => _showWorkoutPlanChangeDialog(context),
                        ),
                        const Divider(height: 1, indent: 56),
                        ListTile(
                          leading: const Icon(AppIcons.request, size: 22),
                          title: const Text(
                            'My plan requests',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          trailing: const Icon(AppIcons.chevronRight, size: 20),
                          onTap: () => _showPlanRequestsSheet(context),
                        ),
                        const Divider(height: 1, indent: 56),
                        ListTile(
                          leading: const Icon(AppIcons.profile, size: 22),
                          title: const Text(
                            'Edit my profile & health details',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          trailing: const Icon(AppIcons.chevronRight, size: 20),
                          onTap: () => Navigator.pushNamed(
                            context,
                            AppRoutes.personalInfo,
                          ),
                        ),
                        const Divider(height: 1, indent: 56),
                        ListTile(
                          leading: const Icon(
                            Icons.swap_horiz_outlined,
                            size: 22,
                          ),
                          title: const Text(
                            'Request trainer change',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          trailing: const Icon(AppIcons.chevronRight, size: 20),
                          onTap: () => Navigator.pushNamed(
                            context,
                            AppRoutes.changeRequest,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
    );
  }
}

/// Clean compact native Android quick-access tile for the Dashboard 2x2 grid.
class _QuickTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback? onTap;

  const _QuickTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final disabled = onTap == null;
    return Material(
      color: AppTokens.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppTokens.radiusCard),
        side: const BorderSide(color: AppTokens.borderSubtle),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTokens.radiusCard),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: disabled ? AppTokens.surfaceAlt : AppTokens.accentSoft,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(
                  icon,
                  size: 20,
                  color: disabled
                      ? AppTokens.neutralGrey
                      : AppTokens.accentTextLight,
                ),
              ),
              const SizedBox(height: 12),
              Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontFamily: AppTokens.fontFamily,
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: disabled ? AppTokens.textMuted : AppTokens.textPrimary,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontFamily: AppTokens.fontFamily,
                  fontSize: 12,
                  color: AppTokens.textMuted,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
