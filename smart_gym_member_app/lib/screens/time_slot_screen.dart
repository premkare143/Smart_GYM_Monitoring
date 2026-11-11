import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/member_provider.dart';
import '../services/api_service.dart';
import '../utils/constants.dart';

/// Step 5: Pick an available time slot for the selected trainer.
class TimeSlotScreen extends StatefulWidget {
  final String trainerId;
  const TimeSlotScreen({super.key, required this.trainerId});

  @override
  State<TimeSlotScreen> createState() => _TimeSlotScreenState();
}

class _TimeSlotScreenState extends State<TimeSlotScreen> {
  bool _loading = true;
  List<dynamic> _slots = [];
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
      final mp = context.read<MemberProvider>();
      final draftTrainerId = mp.draftProfile['_selectedTrainerId'] as String? ??
          mp.draftProfile['trainerId'] as String? ??
          '';

      final id = widget.trainerId.isNotEmpty
          ? widget.trainerId
          : ((ModalRoute.of(context)?.settings.arguments
                  as Map<String, dynamic>?)?['_selectedTrainerId'] as String? ??
              draftTrainerId);

      if (id.isEmpty) {
        throw 'No trainer selected. Please choose a trainer first.';
      }

      final data = await ApiService.getSlots(id);
      _slots = data['slots'] as List<dynamic>;
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _selectSlot(Map<String, dynamic> slot) {
    final slotData = {
      '_selectedSlot': slot,
      '_selectedSlotId': slot['_id'] as String,
      'timeSlotId': slot['_id'] as String,
    };

    // Store in MemberProvider
    context.read<MemberProvider>().updateDraft(slotData);

    final existing =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    Navigator.pushNamed(
      context,
      AppRoutes.profileReview,
      arguments: {
        ...?existing,
        ...slotData,
      },
    );
  }

  String _slotLabel(Map<String, dynamic> s) {
    final day = s['day'] ?? '';
    final start = s['startTime'] ?? '';
    final end = s['endTime'] ?? '';
    final shift = s['shift'] ?? '';
    return '$day  $start – $end  ($shift)';
  }

  @override
  Widget build(BuildContext context) {
    final args =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    final mp = context.watch<MemberProvider>();
    final trainer = args?['_selectedTrainer'] as Map<String, dynamic>? ??
        mp.draftProfile['_selectedTrainer'] as Map<String, dynamic>?;

    final trainerName =
        trainer != null ? '${trainer['name']} ${trainer['surname']}' : '';

    return Scaffold(
      appBar: AppBar(title: const Text('Select Time Slot')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text('Error: $_error'),
                      TextButton(onPressed: _load, child: const Text('Retry')),
                    ],
                  ),
                )
              : Column(
                  children: [
                    if (trainerName.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.all(12),
                        child: Text('Trainer: $trainerName',
                            style: const TextStyle(fontWeight: FontWeight.bold)),
                      ),
                    _slots.isEmpty
                        ? const Expanded(
                            child: Center(
                                child: Text('No available slots for this trainer')))
                        : Expanded(
                            child: ListView.builder(
                              itemCount: _slots.length,
                              itemBuilder: (_, i) {
                                final s = _slots[i] as Map<String, dynamic>;
                                return ListTile(
                                  title: Text(_slotLabel(s)),
                                  trailing: const Icon(Icons.chevron_right),
                                  onTap: () => _selectSlot(s),
                                );
                              },
                            ),
                          ),
                  ],
                ),
    );
  }
}
