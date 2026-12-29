import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/member_provider.dart';
import '../services/api_service.dart';
import '../utils/constants.dart';

/// Step 4: Pick a trainer filtered by slot time (Morning vs Evening), with member-safe profile review.
class TrainerSelectionScreen extends StatefulWidget {
  const TrainerSelectionScreen({super.key});

  @override
  State<TrainerSelectionScreen> createState() => _TrainerSelectionScreenState();
}

class _TrainerSelectionScreenState extends State<TrainerSelectionScreen> {
  bool _loading = true;
  List<dynamic> _trainers = [];
  String? _error;
  String _selectedShift = 'all'; // 'all', 'morning', 'evening'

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
      final data = await ApiService.getTrainers(_selectedShift);
      _trainers = data['trainers'] as List<dynamic>;
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _onShiftChanged(String shift) {
    if (_selectedShift == shift) return;
    setState(() => _selectedShift = shift);
    _load();
  }

  void _selectTrainer(Map<String, dynamic> trainer, {bool chooseSlot = false}) {
    final trainerData = {
      '_selectedTrainer': trainer,
      '_selectedTrainerId': trainer['_id'] as String,
      'trainerId': trainer['_id'] as String,
      'preferredShift': _selectedShift != 'all'
          ? _selectedShift
          : (trainer['shift'] ?? 'morning'),
    };

    // Keep draft updated in MemberProvider
    context.read<MemberProvider>().updateDraft(trainerData);

    final existing =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    final merged = {...?existing, ...trainerData};

    if (chooseSlot) {
      Navigator.pushNamed(context, AppRoutes.timeSlot, arguments: merged);
    } else {
      Navigator.pushNamed(context, AppRoutes.profileReview, arguments: merged);
    }
  }

  void _showTrainerProfile(Map<String, dynamic> trainer) {
    final name = '${trainer['name'] ?? ''} ${trainer['surname'] ?? ''}'.trim();
    final spec = trainer['specialization'] ?? 'General Fitness';
    final qual = trainer['qualification'] ?? 'Certified Trainer';
    final exp = trainer['experience'] != null
        ? '${trainer['experience']} Years'
        : 'Experienced';
    final hours =
        trainer['availability'] ??
        (trainer['shift'] == 'evening'
            ? '04:00 PM – 10:00 PM'
            : '06:00 AM – 12:00 PM');
    final shift = trainer['shift'] != null
        ? trainer['shift'].toString().toUpperCase()
        : 'MORNING';
    final summary =
        trainer['experienceDetails'] as String? ??
        'Certified fitness specialist committed to technique, safe progression, and achieving member goals.';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 30),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 16),
                  decoration: BoxDecoration(
                    color: Colors.grey.shade400,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              Row(
                children: [
                  CircleAvatar(
                    radius: 30,
                    backgroundColor: Colors.indigo.shade100,
                    child: const Icon(
                      Icons.person,
                      size: 36,
                      color: Colors.indigo,
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          name,
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.indigo.shade50,
                            borderRadius: BorderRadius.circular(4),
                            border: Border.all(color: Colors.indigo.shade200),
                          ),
                          child: Text(
                            spec,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                              color: Colors.indigo.shade800,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const Divider(height: 28),
              _infoRow(Icons.verified, 'Certification', qual),
              const SizedBox(height: 10),
              _infoRow(Icons.timeline, 'Experience', exp),
              const SizedBox(height: 10),
              _infoRow(Icons.access_time, 'Availability', hours),
              const SizedBox(height: 10),
              _infoRow(
                Icons.wb_sunny_outlined,
                'Assigned Shift',
                '$shift SHIFT',
              ),
              const SizedBox(height: 10),
              _infoRow(Icons.notes, 'Background', summary),
              const SizedBox(height: 24),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      icon: const Icon(Icons.schedule, size: 18),
                      label: const Text('Pick Time Slot'),
                      onPressed: () {
                        Navigator.pop(ctx);
                        _selectTrainer(trainer, chooseSlot: true);
                      },
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ElevatedButton.icon(
                      icon: const Icon(Icons.check_circle, size: 18),
                      label: const Text('Select Trainer'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.indigo,
                        foregroundColor: Colors.white,
                      ),
                      onPressed: () {
                        Navigator.pop(ctx);
                        _selectTrainer(trainer, chooseSlot: false);
                      },
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _infoRow(IconData icon, String label, String value) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: Colors.blueGrey),
        const SizedBox(width: 10),
        SizedBox(
          width: 120,
          child: Text(
            '$label:',
            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
          ),
        ),
        Expanded(
          child: Text(
            value,
            style: const TextStyle(fontSize: 13, color: Colors.black87),
          ),
        ),
      ],
    );
  }

  void _skipTrainer() {
    final firstTrainer = _trainers.isNotEmpty
        ? _trainers[0] as Map<String, dynamic>
        : null;
    final trainerData = {
      if (firstTrainer != null) ...{
        '_selectedTrainer': firstTrainer,
        '_selectedTrainerId': firstTrainer['_id'] as String,
        'trainerId': firstTrainer['_id'] as String,
      },
    };

    context.read<MemberProvider>().updateDraft(trainerData);

    final existing =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    final merged = {...?existing, ...trainerData};
    Navigator.pushNamed(context, AppRoutes.profileReview, arguments: merged);
  }

  @override
  Widget build(BuildContext context) {
    final mp = context.watch<MemberProvider>();
    final selectedTrainerId =
        mp.draftProfile['_selectedTrainerId'] as String? ??
        mp.draftProfile['trainerId'] as String? ??
        '';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Select Trainer & Slot Time'),
        actions: [
          TextButton(
            onPressed: _skipTrainer,
            child: const Text(
              'Auto-Assign',
              style: TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          // Shift Time Filter Bar
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            color: Colors.grey.shade100,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Choose Preferred Slot Time:',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _filterChip(
                        label: 'Morning',
                        subtitle: '6 AM – 12 PM',
                        shift: 'morning',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _filterChip(
                        label: 'Evening',
                        subtitle: '4 PM – 10 PM',
                        shift: 'evening',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: _filterChip(
                        label: 'All Slots',
                        subtitle: 'Any Shift',
                        shift: 'all',
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                ? Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text('Error: $_error'),
                        const SizedBox(height: 8),
                        ElevatedButton(
                          onPressed: _load,
                          child: const Text('Retry'),
                        ),
                      ],
                    ),
                  )
                : _trainers.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.event_busy,
                            size: 48,
                            color: Colors.grey.shade400,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'No ${_selectedShift != 'all' ? _selectedShift : ''} trainers found.',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 16,
                            ),
                          ),
                          const SizedBox(height: 4),
                          const Text(
                            'Try selecting "All Slots" to view all active gym trainers.',
                          ),
                          const SizedBox(height: 12),
                          OutlinedButton(
                            onPressed: () => _onShiftChanged('all'),
                            child: const Text('Show All Trainers'),
                          ),
                        ],
                      ),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: _trainers.length,
                    itemBuilder: (_, i) {
                      final t = _trainers[i] as Map<String, dynamic>;
                      final tid = t['_id'] as String? ?? '';
                      final isSelected =
                          tid.isNotEmpty && tid == selectedTrainerId;
                      final name = '${t['name'] ?? ''} ${t['surname'] ?? ''}'
                          .trim();
                      final spec =
                          t['specialization'] ?? 'Strength & Conditioning';
                      final exp = t['experience'] != null
                          ? '${t['experience']} yrs exp'
                          : '';
                      final qual = t['qualification'] ?? '';
                      final hours = t['availability'] ?? '';

                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        elevation: isSelected ? 4 : 2,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                          side: BorderSide(
                            color: isSelected
                                ? Colors.indigo
                                : Colors.grey.shade200,
                            width: isSelected ? 2 : 1,
                          ),
                        ),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(10),
                          onTap: () => _showTrainerProfile(t),
                          child: Padding(
                            padding: const EdgeInsets.all(12),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    CircleAvatar(
                                      backgroundColor: isSelected
                                          ? Colors.indigo
                                          : Colors.indigo.shade50,
                                      child: Icon(
                                        Icons.fitness_center,
                                        color: isSelected
                                            ? Colors.white
                                            : Colors.indigo,
                                      ),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            children: [
                                              Text(
                                                name,
                                                style: const TextStyle(
                                                  fontWeight: FontWeight.bold,
                                                  fontSize: 15,
                                                ),
                                              ),
                                              if (isSelected) ...[
                                                const SizedBox(width: 6),
                                                const Icon(
                                                  Icons.check_circle,
                                                  size: 16,
                                                  color: Colors.indigo,
                                                ),
                                              ],
                                            ],
                                          ),
                                          Text(
                                            spec,
                                            style: TextStyle(
                                              color: Colors.indigo.shade700,
                                              fontSize: 12,
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    IconButton(
                                      icon: const Icon(
                                        Icons.info_outline,
                                        color: Colors.indigo,
                                      ),
                                      tooltip: 'Review Profile',
                                      onPressed: () => _showTrainerProfile(t),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 4,
                                  children: [
                                    if (exp.isNotEmpty)
                                      _badge(
                                        Icons.timeline,
                                        exp,
                                        Colors.grey.shade100,
                                        Colors.black87,
                                      ),
                                    if (qual.isNotEmpty)
                                      _badge(
                                        Icons.verified,
                                        qual,
                                        Colors.blue.shade50,
                                        Colors.blue.shade900,
                                      ),
                                    if (hours.isNotEmpty)
                                      _badge(
                                        Icons.access_time,
                                        hours,
                                        Colors.amber.shade50,
                                        Colors.amber.shade900,
                                      ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.end,
                                  children: [
                                    TextButton.icon(
                                      icon: const Icon(
                                        Icons.remove_red_eye,
                                        size: 16,
                                      ),
                                      label: const Text('Review Profile'),
                                      onPressed: () => _showTrainerProfile(t),
                                    ),
                                    const SizedBox(width: 8),
                                    ElevatedButton(
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: Colors.indigo,
                                        foregroundColor: Colors.white,
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 14,
                                          vertical: 8,
                                        ),
                                      ),
                                      onPressed: () => _showTrainerProfile(t),
                                      child: const Text('Select'),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  Widget _badge(IconData icon, String label, Color bg, Color textCol) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(4),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12, color: textCol),
          const SizedBox(width: 4),
          Text(label, style: TextStyle(fontSize: 11, color: textCol)),
        ],
      ),
    );
  }

  Widget _filterChip({
    required String label,
    required String subtitle,
    required String shift,
  }) {
    final active = _selectedShift == shift;
    return GestureDetector(
      onTap: () => _onShiftChanged(shift),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 6),
        decoration: BoxDecoration(
          color: active ? Colors.indigo : Colors.white,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: active ? Colors.indigo : Colors.grey.shade300,
            width: active ? 1.5 : 1,
          ),
        ),
        child: Column(
          children: [
            Text(
              label,
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 12,
                color: active ? Colors.white : Colors.black87,
              ),
            ),
            Text(
              subtitle,
              style: TextStyle(
                fontSize: 10,
                color: active ? Colors.white70 : Colors.grey.shade600,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
