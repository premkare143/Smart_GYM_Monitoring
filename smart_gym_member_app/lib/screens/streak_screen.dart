import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../theme/app_icons.dart';
import '../theme/app_tokens.dart';

/// Snapchat-style workout streak screen displaying server-computed values:
/// current/longest/total, Mon-Sun week strip, month calendar, milestones.
class StreakScreen extends StatefulWidget {
  const StreakScreen({super.key});

  @override
  State<StreakScreen> createState() => _StreakScreenState();
}

class _StreakScreenState extends State<StreakScreen> with WidgetsBindingObserver {
  bool _loading = true;
  String? _error;
  Map<String, dynamic>? _data;
  String? _month;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _load();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final q = _month != null ? '?month=$_month' : '';
      final res = await ApiService.get('/adherence/members/me/streak$q');
      if (mounted) {
        setState(() {
          _data = res;
          _month ??= res['today']?.toString().substring(0, 7);
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _loading = false;
        });
      }
    }
  }

  void _shiftMonth(int delta) {
    if (_month == null) return;
    final parts = _month!.split('-').map(int.parse).toList();
    final dt = DateTime(parts[0], parts[1] + delta, 1);
    setState(() {
      _month = '${dt.year}-${dt.month.toString().padLeft(2, '0')}';
    });
    _load();
  }

  Color _stateBg(String state) {
    switch (state) {
      case 'done':
        return AppTokens.accentSoft;
      case 'shield':
        return AppTokens.infoBg;
      case 'missed':
        return AppTokens.errorBg;
      case 'today':
        return AppTokens.warningBg;
      case 'rest':
        return AppTokens.surfaceAlt;
      default:
        return AppTokens.white;
    }
  }

  Color _stateFg(String state) {
    switch (state) {
      case 'done':
        return AppTokens.accentTextLight;
      case 'shield':
        return AppTokens.infoText;
      case 'missed':
        return AppTokens.errorText;
      case 'today':
        return AppTokens.warningText;
      default:
        return AppTokens.textMuted;
    }
  }

  void _showDayDetails(Map<String, dynamic> day) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('${day['date']} (${day['dayName']})'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Status: ${day['state']}'),
            if ((day['focus'] ?? '').toString().isNotEmpty)
              Text('Focus: ${day['focus']}'),
            if ((day['exercisesTotal'] ?? 0) > 0)
              Text(
                'Exercises: ${day['exercisesDone']}/${day['exercisesTotal']}',
              ),
            if (day['completedAt'] != null)
              Text(
                'Completed: ${day['completedAt'].toString().replaceFirst('T', ' ').split('.').first}',
              ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final streak = (_data?['streak'] as Map<String, dynamic>?) ?? {};
    final current = streak['currentStreak'] ?? 0;
    final longest = streak['longestStreak'] ?? 0;
    final total = streak['totalWorkouts'] ?? 0;
    final shieldsUsed = streak['shieldsUsedThisWeek'] ?? 0;
    final earned = ((streak['earnedMilestones'] as List<dynamic>?) ?? [])
        .map((e) => e as num)
        .toSet();
    final milestones = ((_data?['milestones'] as List<dynamic>?) ?? [3, 7, 14, 30, 60, 100])
        .map((e) => e as num)
        .toList();
    final weekStrip = (_data?['weekStrip'] as List<dynamic>?) ?? [];
    final monthAtt = (_data?['monthAttendance'] as Map<String, dynamic>?) ?? {};
    final calendar = (monthAtt['calendar'] as List<dynamic>?) ?? [];
    final todayDone = _data?['todayDone'] == true;
    final hourNow = DateTime.now().hour;
    final showEveningBanner = !todayDone && current > 0 && hourNow >= 18;

    return Scaffold(
      appBar: AppBar(title: const Text('Workout Streak')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : _error != null
                ? ListView(
                    padding: const EdgeInsets.all(24),
                    children: [Text('Error: $_error')],
                  )
                : ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      if (showEveningBanner)
                        Container(
                          padding: const EdgeInsets.all(12),
                          margin: const EdgeInsets.only(bottom: 14),
                          decoration: BoxDecoration(
                            color: AppTokens.warningBg,
                            border: Border.all(color: AppTokens.warningBorder),
                            borderRadius: BorderRadius.circular(AppTokens.radiusInput),
                          ),
                          child: Text(
                            "Complete today's workout to keep your $current-day streak",
                            style: const TextStyle(
                              fontWeight: FontWeight.w600,
                              color: AppTokens.warningText,
                            ),
                          ),
                        ),
                      // Hero streak card
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(20),
                          child: Column(
                            children: [
                              const Icon(
                                AppIcons.streak,
                                size: 48,
                                color: AppTokens.accentTextLight,
                              ),
                              const SizedBox(height: 6),
                              AnimatedSwitcher(
                                duration: MediaQuery.disableAnimationsOf(context)
                                    ? Duration.zero
                                    : const Duration(milliseconds: 220),
                                child: Text(
                                  '$current',
                                  key: ValueKey(current),
                                  style: const TextStyle(
                                    fontSize: 40,
                                    fontWeight: FontWeight.w600,
                                    color: AppTokens.textPrimary,
                                  ),
                                ),
                              ),
                              const Text(
                                'day streak',
                                style: TextStyle(
                                  fontSize: 15,
                                  color: AppTokens.textMuted,
                                ),
                              ),
                              const SizedBox(height: 16),
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                                children: [
                                  _StatItem(label: 'Longest', value: '$longest'),
                                  _StatItem(label: 'Total', value: '$total'),
                                  _StatItem(
                                    label: 'Shields',
                                    value: '$shieldsUsed/${_data?['shieldsPerWeek'] ?? 1}',
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),

                      // Mon-Sun week strip
                      const Text(
                        'This week',
                        style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: weekStrip.map((raw) {
                          final d = raw as Map<String, dynamic>;
                          final st = d['state']?.toString() ?? 'upcoming';
                          return Expanded(
                            child: Container(
                              margin: const EdgeInsets.symmetric(horizontal: 2),
                              padding: const EdgeInsets.symmetric(vertical: 10),
                              decoration: BoxDecoration(
                                color: _stateBg(st),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: AppTokens.borderSubtle),
                              ),
                              child: Column(
                                children: [
                                  Text(
                                    d['day']?.toString() ?? '',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                      color: _stateFg(st),
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Icon(
                                    st == 'done'
                                        ? AppIcons.done
                                        : st == 'shield'
                                            ? Icons.shield_outlined
                                            : st == 'rest'
                                                ? AppIcons.rest
                                                : st == 'missed'
                                                    ? Icons.close_outlined
                                                    : Icons.circle_outlined,
                                    size: 16,
                                    color: _stateFg(st),
                                  ),
                                ],
                              ),
                            ),
                          );
                        }).toList(),
                      ),
                      const SizedBox(height: 20),

                      // Month calendar
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'Attendance ($_month) · ${monthAtt['attendancePct'] ?? 0}%',
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          Row(
                            children: [
                              IconButton(
                                icon: const Icon(Icons.chevron_left),
                                onPressed: () => _shiftMonth(-1),
                              ),
                              IconButton(
                                icon: const Icon(Icons.chevron_right),
                                onPressed: () => _shiftMonth(1),
                              ),
                            ],
                          ),
                        ],
                      ),
                      GridView.builder(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        itemCount: calendar.length,
                        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 7,
                          mainAxisSpacing: 6,
                          crossAxisSpacing: 6,
                        ),
                        itemBuilder: (ctx, i) {
                          final day = calendar[i] as Map<String, dynamic>;
                          final st = day['state']?.toString() ?? 'upcoming';
                          final numStr = day['date'].toString().split('-').last;
                          return InkWell(
                            onTap: () => _showDayDetails(day),
                            borderRadius: BorderRadius.circular(8),
                            child: Container(
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: _stateBg(st),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: AppTokens.borderSubtle),
                              ),
                              child: Text(
                                numStr,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: _stateFg(st),
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                      const SizedBox(height: 20),

                      // Milestones
                      const Text(
                        'Milestones',
                        style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: milestones.map((ms) {
                          final isEarned = earned.contains(ms);
                          return Chip(
                            avatar: Icon(
                              isEarned ? AppIcons.done : AppIcons.streak,
                              size: 16,
                              color: isEarned
                                  ? AppTokens.accentTextLight
                                  : AppTokens.neutralGrey,
                            ),
                            label: Text('$ms days'),
                            backgroundColor: isEarned
                                ? AppTokens.accentSoft
                                : AppTokens.white,
                          );
                        }).toList(),
                      ),
                    ],
                  ),
      ),
    );
  }
}

class _StatItem extends StatelessWidget {
  final String label;
  final String value;
  const _StatItem({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          value,
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600),
        ),
        Text(
          label,
          style: const TextStyle(fontSize: 12, color: AppTokens.textMuted),
        ),
      ],
    );
  }
}
