import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/member_provider.dart';
import '../utils/constants.dart';

/// Step 3: Fitness goals, workout experience, diet preference.
class GoalsInfoScreen extends StatefulWidget {
  const GoalsInfoScreen({super.key});

  @override
  State<GoalsInfoScreen> createState() => _GoalsInfoScreenState();
}

class _GoalsInfoScreenState extends State<GoalsInfoScreen> {
  String? _fitnessGoal;
  final _fitnessGoalOtherCtrl = TextEditingController();
  String? _workoutExperience;
  String? _dietPreference;
  final _dietPrefOtherCtrl = TextEditingController();
  bool _initialized = false;

  static const _goals = [
    'weight_loss',
    'weight_gain',
    'muscle_building',
    'general_fitness',
    'other',
  ];

  static const _experiences = [
    'none',
    'less_than_1_year',
    '1_to_3_years',
    'more_than_3_years',
  ];

  static const _diets = ['vegetarian', 'non_vegetarian', 'vegan', 'other'];

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_initialized) {
      final mp = Provider.of<MemberProvider>(context, listen: false);
      final draft = mp.draftProfile;
      final profile = mp.profile;
      final args =
          ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;

      final fg = (args?['fitnessGoal'] ?? draft['fitnessGoal'] ?? profile?['fitnessGoal'])?.toString().toLowerCase();
      if (fg != null && _goals.contains(fg)) {
        _fitnessGoal = fg;
      }

      final fgo = args?['fitnessGoalOther'] ?? draft['fitnessGoalOther'] ?? profile?['fitnessGoalOther'];
      if (fgo != null) _fitnessGoalOtherCtrl.text = fgo.toString();

      final we = (args?['workoutExperience'] ?? draft['workoutExperience'] ?? profile?['workoutExperience'])?.toString().toLowerCase();
      if (we != null && _experiences.contains(we)) {
        _workoutExperience = we;
      }

      final dp = (args?['dietPreference'] ?? draft['dietPreference'] ?? profile?['dietPreference'])?.toString().toLowerCase();
      if (dp != null && _diets.contains(dp)) {
        _dietPreference = dp;
      }

      final dpo = args?['dietPreferenceOther'] ?? draft['dietPreferenceOther'] ?? profile?['dietPreferenceOther'];
      if (dpo != null) _dietPrefOtherCtrl.text = dpo.toString();

      _initialized = true;
    }
  }

  @override
  void dispose() {
    _fitnessGoalOtherCtrl.dispose();
    _dietPrefOtherCtrl.dispose();
    super.dispose();
  }

  void _next() {
    if (_fitnessGoal == null) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Select fitness goal')));
      return;
    }
    if (_fitnessGoal == 'other' &&
        _fitnessGoalOtherCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Describe your fitness goal')));
      return;
    }
    if (_workoutExperience == null) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Select workout experience')));
      return;
    }
    if (_dietPreference == null) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Select diet preference')));
      return;
    }
    if (_dietPreference == 'other' &&
        _dietPrefOtherCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Describe your diet preference')));
      return;
    }

    final data = {
      'fitnessGoal': _fitnessGoal,
      if (_fitnessGoal == 'other')
        'fitnessGoalOther': _fitnessGoalOtherCtrl.text.trim(),
      'workoutExperience': _workoutExperience,
      'dietPreference': _dietPreference,
      if (_dietPreference == 'other')
        'dietPreferenceOther': _dietPrefOtherCtrl.text.trim(),
    };

    // Store in MemberProvider
    context.read<MemberProvider>().updateDraft(data);

    final existing =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    final merged = {...?existing, ...data};
    Navigator.pushNamed(context, AppRoutes.trainerSelection, arguments: merged);
  }

  /// Renders a labelled RadioGroup block using the Flutter 3.47 RadioGroup widget.
  Widget _radioSection<T>(
    String title,
    List<T> values,
    T? selected,
    ValueChanged<T?> onChanged,
  ) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
        RadioGroup<T>(
          groupValue: selected,
          onChanged: onChanged,
          child: Column(
            children: values
                .map((v) => RadioListTile<T>(
                      title: Text(v.toString()),
                      value: v,
                    ))
                .toList(),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Goals & Preferences')),
      body: SafeArea(
        child: SingleChildScrollView(
          physics: const BouncingScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _radioSection<String>(
                'Fitness Goal *',
                _goals,
                _fitnessGoal,
                (v) {
                  if (v != null) setState(() => _fitnessGoal = v);
                },
              ),
              if (_fitnessGoal == 'other')
                Padding(
                  padding: const EdgeInsets.only(left: 16, bottom: 8),
                  child: TextField(
                    controller: _fitnessGoalOtherCtrl,
                    decoration: const InputDecoration(
                        labelText: 'Describe your goal'),
                  ),
                ),
              const Divider(),
              _radioSection<String>(
                'Workout Experience *',
                _experiences,
                _workoutExperience,
                (v) {
                  if (v != null) setState(() => _workoutExperience = v);
                },
              ),
              const Divider(),
              _radioSection<String>(
                'Diet Preference *',
                _diets,
                _dietPreference,
                (v) {
                  if (v != null) setState(() => _dietPreference = v);
                },
              ),
              if (_dietPreference == 'other')
                Padding(
                  padding: const EdgeInsets.only(left: 16, bottom: 8),
                  child: TextField(
                    controller: _dietPrefOtherCtrl,
                    decoration: const InputDecoration(
                        labelText: 'Describe your preference'),
                  ),
                ),
              const SizedBox(height: 24),
              ElevatedButton(
                  onPressed: _next,
                  child: const Text('Next: Select Trainer')),
            ],
          ),
        ),
      ),
    );
  }
}
