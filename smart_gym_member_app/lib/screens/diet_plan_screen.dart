import 'package:flutter/material.dart';
import '../services/api_service.dart';

/// Plain Material diet plan screen for members:
/// - Today's meals card (weekday mapped)
/// - Weekly 7-day diet plan view
/// - Request diet plan button & My diet requests list
/// - Suggest supplements button (on-click only, 24h rate-limited on server)
/// - Past approved diet plans (read-only)
class DietPlanScreen extends StatefulWidget {
  const DietPlanScreen({super.key});

  @override
  State<DietPlanScreen> createState() => _DietPlanScreenState();
}

class _DietPlanScreenState extends State<DietPlanScreen> {
  static const _weekdays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];

  bool _loading = true;
  bool _busy = false;
  String? _error;
  String? _msg;
  Map<String, dynamic>? _activePlan;
  List<dynamic> _history = [];
  List<dynamic> _requests = [];
  List<dynamic> _supplementRequests = [];
  List<dynamic> _supplements = [];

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
      final planRes = await ApiService.get('/diet-plans/my');
      final histRes = await ApiService.get('/diet-plans/my/history');
      final reqRes = await ApiService.get('/diet-plans/my/requests');
      final supReqRes = await ApiService.get('/diet-plans/my/supplement-requests');
      final supRes = await ApiService.get('/diet-plans/my/supplements');
      _activePlan = planRes['plan'] as Map<String, dynamic>?;
      _history = (histRes['plans'] as List<dynamic>?) ?? [];
      _requests = (reqRes['requests'] as List<dynamic>?) ?? [];
      _supplementRequests = (supReqRes['requests'] as List<dynamic>?) ?? [];
      _supplements = (supRes['suggestions'] as List<dynamic>?) ?? [];
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _requestDietPlan() async {
    final controller = TextEditingController();
    final note = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Request diet plan'),
        content: TextField(
          controller: controller,
          decoration: const InputDecoration(
            labelText: 'Optional note for your dietitian',
            border: OutlineInputBorder(),
          ),
          maxLines: 2,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, controller.text.trim()),
            child: const Text('Send Request'),
          ),
        ],
      ),
    );
    if (note == null) return;

    setState(() {
      _busy = true;
      _error = null;
      _msg = null;
    });
    try {
      await ApiService.post('/diet-plans/requests', {'kind': 'new_plan', 'note': note});
      _msg = 'Diet plan request sent to your dietitian.';
      await _load();
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _requestSupplements() async {
    final noteCtrl = TextEditingController();
    final otherCtrl = TextEditingController();
    bool onMed = false;
    String pregnant = 'not_applicable';

    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setD) => AlertDialog(
          title: const Text('Request supplements'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Supplements are optional. Your dietitian will review them.'),
                const SizedBox(height: 8),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Are you taking any medication?'),
                  value: onMed,
                  onChanged: (v) => setD(() => onMed = v),
                ),
                DropdownButtonFormField<String>(
                  initialValue: pregnant,
                  decoration: const InputDecoration(labelText: 'Pregnant or breastfeeding?'),
                  items: const [
                    DropdownMenuItem(value: 'not_applicable', child: Text('Not applicable')),
                    DropdownMenuItem(value: 'no', child: Text('No')),
                    DropdownMenuItem(value: 'yes', child: Text('Yes')),
                  ],
                  onChanged: (v) => setD(() => pregnant = v ?? 'not_applicable'),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: otherCtrl,
                  decoration: const InputDecoration(labelText: 'Other health note (optional)'),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: noteCtrl,
                  decoration: const InputDecoration(labelText: 'Note for dietitian (optional)'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
            ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Send Request')),
          ],
        ),
      ),
    );
    if (ok != true) return;

    setState(() {
      _busy = true;
      _error = null;
      _msg = null;
    });
    try {
      await ApiService.post('/diet-plans/supplement-requests', {
        'note': noteCtrl.text.trim(),
        'medicationFlag': onMed,
        'pregnantOrBreastfeeding': pregnant,
        'otherHealthNote': otherCtrl.text.trim(),
      });
      _msg = 'Supplement request sent to your dietitian.';
      await _load();
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final todayName = _weekdays[DateTime.now().weekday - 1];
    final hasOpenReq = _requests.any((r) => (r as Map)['status'] == 'Open');
    final hasOpenSupReq = _supplementRequests.any((r) => (r as Map)['status'] == 'Open');

    return Scaffold(
      appBar: AppBar(
        title: const Text('Diet Plan'),
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh)),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  if (_error != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Text(_error!, style: const TextStyle(color: Colors.red)),
                    ),
                  if (_msg != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Text(_msg!, style: const TextStyle(color: Colors.green)),
                    ),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      ElevatedButton(
                        onPressed: (_busy || hasOpenReq) ? null : _requestDietPlan,
                        child: Text(hasOpenReq ? 'Diet request open' : 'Request diet plan'),
                      ),
                      OutlinedButton(
                        onPressed: (_busy || hasOpenSupReq) ? null : _requestSupplements,
                        child: Text(hasOpenSupReq ? 'Supplement request open' : 'Request supplements'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  _buildTodaysMeals(todayName),
                  const SizedBox(height: 16),
                  _buildWeeklyView(),
                  const SizedBox(height: 16),
                  _buildSupplementsSection(),
                  const SizedBox(height: 16),
                  _buildRequestsSection(),
                  const SizedBox(height: 16),
                  _buildHistorySection(),
                ],
              ),
            ),
    );
  }

  Widget _buildTodaysMeals(String todayName) {
    if (_activePlan == null) {
      return const Card(
        child: Padding(
          padding: EdgeInsets.all(12),
          child: Text('No approved diet plan yet. Send a request to your dietitian.'),
        ),
      );
    }
    final days = (_activePlan!['days'] as List<dynamic>?) ?? [];
    final todayObj = days.cast<Map<String, dynamic>?>().firstWhere(
          (d) => (d?['day'] ?? '').toString().toLowerCase() == todayName.toLowerCase(),
          orElse: () => days.isNotEmpty ? days.first as Map<String, dynamic> : null,
        );
    final targets = _activePlan!['targets'] as Map<String, dynamic>?;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text("Today's meals ($todayName)", style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            if (targets != null)
              Padding(
                padding: const EdgeInsets.only(top: 4, bottom: 8),
                child: Text(
                  'Target: ${targets['dailyCalories']} kcal | P ${targets['dailyProteinG']}g · C ${targets['dailyCarbsG']}g · F ${targets['dailyFatG']}g',
                  style: const TextStyle(fontSize: 13),
                ),
              ),
            if (todayObj == null)
              const Text('No meals listed for today.')
            else
              ...((todayObj['meals'] as List<dynamic>?) ?? []).map((m) {
                final meal = m as Map<String, dynamic>;
                final items = (meal['items'] as List<dynamic>?) ?? [];
                return Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('${meal['mealName']} (${meal['mealTime'] ?? ''}) — ${meal['totalCalories']} kcal',
                          style: const TextStyle(fontWeight: FontWeight.w600)),
                      ...items.map((it) {
                        final item = it as Map<String, dynamic>;
                        return Text(
                          '  • ${item['food']} — ${item['quantityGrams'] ?? '-'} g (${item['calories']} kcal)',
                        );
                      }),
                    ],
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }

  Widget _buildWeeklyView() {
    if (_activePlan == null) return const SizedBox.shrink();
    final days = (_activePlan!['days'] as List<dynamic>?) ?? [];
    if (days.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('Weekly Diet Plan', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        const SizedBox(height: 6),
        ...days.map((d) {
          final day = d as Map<String, dynamic>;
          return ExpansionTile(
            title: Text('${day['day']} — ${day['totalCalories']} kcal'),
            subtitle: Text('P ${day['totalProteinG']}g · C ${day['totalCarbsG']}g · F ${day['totalFatG']}g'),
            children: ((day['meals'] as List<dynamic>?) ?? []).map((m) {
              final meal = m as Map<String, dynamic>;
              return ListTile(
                dense: true,
                title: Text('${meal['mealName']} (${meal['totalCalories']} kcal)'),
                subtitle: Text(
                  ((meal['items'] as List<dynamic>?) ?? [])
                      .map((it) => '${(it as Map)['food']} (${it['quantityGrams'] ?? '-'}g)')
                      .join(', '),
                ),
              );
            }).toList(),
          );
        }),
      ],
    );
  }

  Widget _buildSupplementsSection() {
    if (_supplements.isEmpty) {
      return const Text('Tap "Suggest supplements" above to view personalized suggestions.');
    }
    final latest = _supplements.first as Map<String, dynamic>;
    final items = (latest['items'] as List<dynamic>?) ?? [];
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Supplement Suggestions', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            if (latest['doctorMessage'] != null)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Text(latest['doctorMessage'].toString(), style: const TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
              ),
            ...items.map((it) {
              final item = it as Map<String, dynamic>;
              return Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${item['name']} (${item['doseRange']})', style: const TextStyle(fontWeight: FontWeight.w600)),
                    Text(item['reason']?.toString() ?? ''),
                    Text('When: ${item['whenToTake']}'),
                  ],
                ),
              );
            }),
            const SizedBox(height: 8),
            const Text('Not medical advice. Check with your dietitian or doctor.',
                style: TextStyle(fontSize: 12, fontStyle: FontStyle.italic)),
          ],
        ),
      ),
    );
  }

  Widget _buildRequestsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('My diet requests', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        if (_requests.isEmpty)
          const Text('No diet requests yet.')
        else
          ..._requests.map((r) {
            final req = r as Map<String, dynamic>;
            return ListTile(
              dense: true,
              title: Text('${req['kind']} — ${req['status']}'),
              subtitle: Text((req['note'] ?? '').toString()),
            );
          }),
      ],
    );
  }

  Widget _buildHistorySection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('Past approved diet plans', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        if (_history.isEmpty)
          const Text('No approved diet plan history yet.')
        else
          ..._history.map((p) {
            final plan = p as Map<String, dynamic>;
            final targets = plan['targets'] as Map<String, dynamic>?;
            return ListTile(
              dense: true,
              title: Text('v${plan['version']} — ${plan['status']}${plan['isActive'] == true ? ' (Active)' : ''}'),
              subtitle: Text('${targets?['dailyCalories'] ?? '-'} kcal · Health v${plan['healthRecordVersion'] ?? 1}'),
            );
          }),
      ],
    );
  }
}
