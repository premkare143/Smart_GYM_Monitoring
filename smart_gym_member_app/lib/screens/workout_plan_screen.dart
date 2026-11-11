import 'package:flutter/material.dart';
import '../services/api_service.dart';

/// Shows the member's active workout plan (approved only shown as final).
class WorkoutPlanScreen extends StatefulWidget {
  const WorkoutPlanScreen({super.key});

  @override
  State<WorkoutPlanScreen> createState() => _WorkoutPlanScreenState();
}

class _WorkoutPlanScreenState extends State<WorkoutPlanScreen> {
  bool _loading = true;
  Map<String, dynamic>? _plan;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final data = await ApiService.getDashboard();
      _plan = data['workoutPlan'] as Map<String, dynamic>?;
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Workout Plan')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text('Error: $_error'))
              : _plan == null
                  ? const Center(child: Text('No workout plan assigned yet.'))
                  : _buildPlan(_plan!),
    );
  }

  Widget _buildPlan(Map<String, dynamic> plan) {
    final status = plan['status'] ?? '-';
    final notes = plan['notes'] ?? '';
    final weekly = plan['weeklyPlan'] as List<dynamic>? ?? [];

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Status: $status',
              style: const TextStyle(fontWeight: FontWeight.bold)),
          if (status != 'approved')
            const Padding(
              padding: EdgeInsets.only(top: 4),
              child: Text('(Plan will show as final only when Approved)'),
            ),
          if (notes.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text('Notes: $notes'),
          ],
          const SizedBox(height: 16),
          if (status == 'approved' && weekly.isNotEmpty)
            ...weekly.map((d) {
              final day = d as Map<String, dynamic>;
              final exercises = day['exercises'] as List<dynamic>? ?? [];
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(day['day'] ?? '',
                      style: const TextStyle(
                          fontWeight: FontWeight.bold, fontSize: 15)),
                  ...exercises.map((e) {
                    final ex = e as Map<String, dynamic>;
                    final eq = ex['equipment'];
                    final equip = eq is List ? eq.join(', ') : (eq?.toString() ?? 'No equipment');
                    return Padding(
                      padding: const EdgeInsets.only(left: 12, bottom: 6),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${ex['name']}  •  ${ex['sets'] ?? '-'} sets × ${ex['reps'] ?? '-'} reps',
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                          Text(
                            'Equipment: $equip',
                            style: TextStyle(
                              fontSize: 12,
                              color: Colors.indigo.shade800,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    );
                  }),
                  const SizedBox(height: 8),
                ],
              );
            })
          else if (status != 'approved')
            const Text('Plan details will be visible once approved.'),
        ],
      ),
    );
  }
}
