import 'package:flutter/material.dart';
import '../services/api_service.dart';

/// Shows the member's active diet plan (approved only shown as final).
class DietPlanScreen extends StatefulWidget {
  const DietPlanScreen({super.key});

  @override
  State<DietPlanScreen> createState() => _DietPlanScreenState();
}

class _DietPlanScreenState extends State<DietPlanScreen> {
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
      _plan = data['dietPlan'] as Map<String, dynamic>?;
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Diet Plan')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text('Error: $_error'))
              : _plan == null
                  ? const Center(child: Text('No diet plan assigned yet.'))
                  : _buildPlan(_plan!),
    );
  }

  Widget _buildPlan(Map<String, dynamic> plan) {
    final status = plan['status'] ?? '-';
    final notes = plan['notes'] ?? '';
    final meals = plan['meals'] as List<dynamic>? ?? [];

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
          if (status == 'approved' && meals.isNotEmpty)
            ...meals.map((m) {
              final meal = m as Map<String, dynamic>;
              final items = meal['items'] as List<dynamic>? ?? [];
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                      '${meal['mealName'] ?? ''}'
                      '${meal['mealTime'] != null ? '  (${meal['mealTime']})' : ''}',
                      style: const TextStyle(
                          fontWeight: FontWeight.bold, fontSize: 15)),
                  if (meal['totalCalories'] != null)
                    Text('  Total: ${meal['totalCalories']} kcal'),
                  ...items.map((it) {
                    final item = it as Map<String, dynamic>;
                    return Padding(
                      padding: const EdgeInsets.only(left: 12, bottom: 2),
                      child: Text(
                          '${item['food']}  •  ${item['calories'] ?? '-'} kcal'),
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
