import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/member_provider.dart';
import '../services/api_service.dart';
import '../utils/constants.dart';

/// Step 6: Review all collected data, then submit or go back to edit.
class ProfileReviewScreen extends StatefulWidget {
  const ProfileReviewScreen({super.key});

  @override
  State<ProfileReviewScreen> createState() => _ProfileReviewScreenState();
}

class _ProfileReviewScreenState extends State<ProfileReviewScreen> {
  bool _submitting = false;

  Future<void> _submit(Map<String, dynamic> fullData,
      String trainerId, String slotId) async {
    setState(() => _submitting = true);
    try {
      final isSubmitted =
          context.read<AuthProvider>().user?['profileSubmitted'] == true ||
          context.read<MemberProvider>().profile?['profileSubmitted'] == true;

      // Clean payload: remove internal UI underscore fields
      final submissionPayload = Map<String, dynamic>.from(fullData)
        ..removeWhere((k, _) => k.startsWith('_'));

      if (trainerId.isNotEmpty) {
        submissionPayload['trainerId'] = trainerId;
      }
      if (slotId.isNotEmpty) {
        submissionPayload['timeSlotId'] = slotId;
      }

      // 1. Submit or update profile
      final profileRes = isSubmitted
          ? await ApiService.updateProfile(submissionPayload)
          : await ApiService.submitProfile(submissionPayload);

      // 2. Ensure trainer selection is recorded if selected
      if (trainerId.isNotEmpty) {
        try {
          await ApiService.selectTrainer(trainerId, slotId.isNotEmpty ? slotId : null);
        } catch (_) {}
      }

      if (!mounted) return;

      // Update MemberProvider profile
      final updatedMember = profileRes['member'] as Map<String, dynamic>;
      final mp = context.read<MemberProvider>();
      mp.setProfile(updatedMember);
      mp.clearDraft();

      // Update AuthProvider user with submitted status
      final auth = context.read<AuthProvider>();
      if (auth.user != null) {
        final u = Map<String, dynamic>.from(auth.user!);
        u['profileSubmitted'] = true;
        auth.setUser(u);
      }

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile saved successfully!')),
      );

      Navigator.pushNamedAndRemoveUntil(
          context, AppRoutes.dashboard, (_) => false);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  Widget _row(String label, dynamic value) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              width: 160,
              child: Text('$label:',
                  style: const TextStyle(fontWeight: FontWeight.bold)),
            ),
            Expanded(child: Text(value?.toString() ?? '-')),
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    final args =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    final mp = context.watch<MemberProvider>();
    final draft = mp.draftProfile;

    // Merge arguments with draft profile
    final combined = <String, dynamic>{
      ...draft,
      ...?args,
    };

    if (combined.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: const Text('Review Profile')),
        body: const Center(child: Text('No data to review')),
      );
    }

    final trainer = combined['_selectedTrainer'] as Map<String, dynamic>?;
    final slot = combined['_selectedSlot'] as Map<String, dynamic>?;
    final trainerId = combined['_selectedTrainerId'] as String? ??
        combined['trainerId'] as String? ??
        '';
    final slotId = combined['_selectedSlotId'] as String? ??
        combined['timeSlotId'] as String? ??
        '';

    final trainerName = trainer != null
        ? '${trainer['name']} ${trainer['surname']}'
        : (trainerId.isNotEmpty ? trainerId : 'None selected');
    final slotLabel = slot != null
        ? '${slot['day']} ${slot['startTime']}–${slot['endTime']} (${slot['shift']})'
        : (slotId.isNotEmpty ? slotId : 'None selected');

    return Scaffold(
      appBar: AppBar(title: const Text('Review & Submit')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('Personal Information',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            _row('Name', '${combined['name'] ?? ''} ${combined['surname'] ?? ''}'.trim()),
            _row('Mobile', combined['mobile']),
            _row('Email', combined['email']),
            _row('Gender', combined['gender']),
            _row('DOB', combined['dob']?.toString().split('T')[0]),
            _row('Address', combined['address']),
            const Divider(height: 24),
            const Text('Health',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            _row('Height (cm)', combined['height']),
            _row('Weight (kg)', combined['weight']),
            _row('Body Fat %', combined['bodyFat']),
            _row('Fitness Level', combined['fitnessLevel']),
            _row('Medical Conditions', combined['medicalConditions']),
            _row('Allergies', combined['allergies']),
            _row('Injuries', combined['injuries']),
            _row('Dietary Restrictions', combined['dietaryRestrictions']),
            const Divider(height: 24),
            const Text('Goals & Preferences',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            _row('Fitness Goal', combined['fitnessGoal']),
            if (combined['fitnessGoalOther'] != null)
              _row('Goal Detail', combined['fitnessGoalOther']),
            _row('Workout Experience', combined['workoutExperience']),
            _row('Diet Preference', combined['dietPreference']),
            if (combined['dietPreferenceOther'] != null)
              _row('Diet Detail', combined['dietPreferenceOther']),
            const Divider(height: 24),
            const Text('Assignment',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            _row('Trainer', trainerName),
            _row('Time Slot', slotLabel),
            const SizedBox(height: 24),
            _submitting
                ? const Center(child: CircularProgressIndicator())
                : ElevatedButton(
                    onPressed: () => _submit(combined, trainerId, slotId),
                    child: const Text('Submit Profile'),
                  ),
            const SizedBox(height: 8),
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Back'),
            ),
          ],
        ),
      ),
    );
  }
}
