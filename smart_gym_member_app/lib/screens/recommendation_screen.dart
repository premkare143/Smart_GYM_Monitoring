import 'package:flutter/material.dart';
import '../services/api_service.dart';

/// Screen displaying AI-generated workout recommendations vetted and approved by Trainer.
class RecommendationScreen extends StatefulWidget {
  const RecommendationScreen({super.key});

  @override
  State<RecommendationScreen> createState() => _RecommendationScreenState();
}

class _RecommendationScreenState extends State<RecommendationScreen> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic>? _suggestionData;

  @override
  void initState() {
    super.initState();
    _fetchApprovedSuggestions();
  }

  Future<void> _fetchApprovedSuggestions() async {
    try {
      final res = await ApiService.getMemberApprovedWorkoutSuggestions();
      if (mounted) {
        setState(() {
          _suggestionData = res;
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

  Future<void> _showRequestChangeDialog(BuildContext context) async {
    final controller = TextEditingController();
    bool submitting = false;

    await showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Request Plan Change'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Tell your trainer what you would like changed (e.g. adjust intensity, new fitness focus, fresh exercise variations, or injury relief).',
                style: TextStyle(fontSize: 13),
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
                              'Request sent to your trainer! They will generate an updated plan.',
                            ),
                            backgroundColor: Colors.green,
                          ),
                        );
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
    return Scaffold(
      appBar: AppBar(title: const Text('Trainer Workout Suggestions')),
      body: SafeArea(
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: const EdgeInsets.all(16),
                child: _buildContent(),
              ),
      ),
    );
  }

  Widget _buildContent() {
    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 40),
          child: Text('Error: $_error', style: const TextStyle(color: Colors.red)),
        ),
      );
    }

    if (_suggestionData == null || _suggestionData!['available'] == false) {
      final msg = _suggestionData?['message'] ??
          'Your trainer has not finalized your recommendations yet.';
      return Card(
        color: Colors.amber.shade50,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Icon(Icons.hourglass_empty, color: Colors.amber.shade800),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  msg,
                  style: TextStyle(color: Colors.amber.shade900, fontSize: 14),
                ),
              ),
            ],
          ),
        ),
      );
    }

    final suggestion = _suggestionData!['suggestion'] as Map<String, dynamic>;
    final trainer = suggestion['trainer'] as Map<String, dynamic>?;
    final trainerName = trainer != null
        ? '${trainer['name']} ${trainer['surname']}'
        : 'Assigned Trainer';
    final notes = suggestion['trainerNotes'] as String? ?? '';
    final schedule = (suggestion['weeklyPlan'] as List<dynamic>?) ??
        (suggestion['reviewedSchedule'] as List<dynamic>?) ??
        [];
    final contraindications =
        (suggestion['contraindicationsApplied'] as List<dynamic>?) ?? [];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Verified badge banner
        Card(
          color: Colors.green.shade50,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(8),
            side: BorderSide(color: Colors.green.shade300),
          ),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                const Icon(Icons.verified, color: Colors.green),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'AI Recommendation • Vetted & Approved',
                        style: TextStyle(
                            fontWeight: FontWeight.bold,
                            color: Colors.green,
                            fontSize: 13),
                      ),
                      Text(
                        'Reviewed by $trainerName',
                        style: TextStyle(color: Colors.green.shade900, fontSize: 13),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),

        if (notes.isNotEmpty) ...[
          const SizedBox(height: 12),
          Card(
            color: Colors.blue.shade50,
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Trainer Advice & Notes:',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  const SizedBox(height: 4),
                  Text(notes, style: const TextStyle(fontSize: 13)),
                ],
              ),
            ),
          ),
        ],

        if (contraindications.isNotEmpty) ...[
          const SizedBox(height: 12),
          Card(
            color: Colors.orange.shade50,
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Personalized Safety Adjustments:',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  const SizedBox(height: 4),
                  ...contraindications.map((c) => Text('• $c', style: const TextStyle(fontSize: 12))),
                ],
              ),
            ),
          ),
        ],

        const SizedBox(height: 20),
        const Text('Weekly Routine',
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        const SizedBox(height: 8),

        ...schedule.map((dayData) {
          final day = dayData['day'] ?? '';
          final focus = dayData['focus'] ?? '';
          final exercises = (dayData['exercises'] as List<dynamic>?) ?? [];

          return Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(day,
                          style: const TextStyle(
                              fontWeight: FontWeight.bold, fontSize: 15)),
                      Text(focus,
                          style: TextStyle(
                              color: Colors.grey.shade700,
                              fontStyle: FontStyle.italic,
                              fontSize: 13)),
                    ],
                  ),
                  const Divider(),
                  if (exercises.isEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      child: Row(
                        children: [
                          Icon(Icons.hotel, size: 18, color: Colors.blueGrey.shade600),
                          const SizedBox(width: 8),
                          Text(
                            'Rest & Recovery Day',
                            style: TextStyle(
                              color: Colors.blueGrey.shade700,
                              fontStyle: FontStyle.italic,
                              fontSize: 13,
                            ),
                          ),
                        ],
                      ),
                    )
                  else
                    ...exercises.map((ex) {
                    final name = ex['name'] ?? '';
                    final eq = ex['equipment'];
                    final equip = eq is List ? eq.join(', ') : (eq?.toString() ?? 'Standard Gym Equipment');
                    final sets = ex['sets'] ?? 3;
                    final reps = ex['reps'] ?? 10;
                    final rest = ex['restSeconds'] ?? 60;
                    final exNote = ex['notes'] ?? '';

                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(name,
                                    style: const TextStyle(
                                        fontWeight: FontWeight.w600,
                                        fontSize: 13)),
                              ),
                              Text('$sets sets × $reps reps (${rest}s rest)',
                                  style: TextStyle(
                                      color: Colors.blueGrey.shade800,
                                      fontSize: 12)),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Row(
                            children: [
                              Icon(Icons.fitness_center, size: 12, color: Colors.indigo.shade400),
                              const SizedBox(width: 4),
                              Text(
                                'Equipment: $equip',
                                style: TextStyle(
                                  color: Colors.indigo.shade800,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          ),
                          if (exNote.isNotEmpty) ...[
                            const SizedBox(height: 2),
                            Text('Guidance: $exNote',
                                style: TextStyle(
                                    color: Colors.grey.shade600, fontSize: 11)),
                          ],
                        ],
                      ),
                    );
                  }),
                ],
              ),
            ),
          );
        }),
        const SizedBox(height: 12),
        ElevatedButton.icon(
          onPressed: () => _showRequestChangeDialog(context),
          icon: const Icon(Icons.edit_calendar),
          label: const Text('Request Workout Plan Change / Variation'),
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.indigo,
            foregroundColor: Colors.white,
            padding: const EdgeInsets.symmetric(vertical: 12),
          ),
        ),
        const SizedBox(height: 24),
      ],
    );
  }
}
