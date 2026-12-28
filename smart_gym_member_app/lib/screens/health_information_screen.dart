import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/member_provider.dart';
import '../services/api_service.dart';
import '../utils/validators.dart';
import '../utils/constants.dart';

/// Step 2: Health information with standardized chip catalogs and one-time edit unlock (§F1).
class HealthInformationScreen extends StatefulWidget {
  const HealthInformationScreen({super.key});

  @override
  State<HealthInformationScreen> createState() =>
      _HealthInformationScreenState();
}

class _HealthInformationScreenState extends State<HealthInformationScreen> {
  final _formKey = GlobalKey<FormState>();

  final _heightCtrl = TextEditingController();
  final _weightCtrl = TextEditingController();
  final _bodyFatCtrl = TextEditingController();

  String? _fitnessLevel;
  static const _levels = ['beginner', 'intermediate', 'advanced'];

  String? _fitnessGoal;
  static const _goals = [
    'weight_loss',
    'weight_gain',
    'muscle_building',
    'general_fitness',
    'other',
  ];

  String? _workoutExperience;
  static const _experiences = [
    'none',
    'less_than_1_year',
    '1_to_3_years',
    'more_than_3_years',
  ];

  String? _dietPreference;
  static const _diets = ['vegetarian', 'non_vegetarian', 'vegan', 'other'];

  // Standardized Chip Catalogs per §5.2
  static const _healthCatalog = [
    'None (Medically Fit)',
    'Hypertension',
    'Hypotension',
    'Diabetes Type 1',
    'Diabetes Type 2',
    'Thyroid Disorder',
    'High Cholesterol',
    'Asthma',
    'Chronic Bronchitis',
    'PCOS / PCOD',
    'Hernia',
  ];

  static const _injuriesCatalog = [
    'None',
    'Lower Back Pain',
    'Knee Ligament Issues',
    'Shoulder Impingement',
    'Cervical Spondylosis',
    'Frozen Shoulder',
    'Wrist / Ankle Sprain',
  ];

  static const _allergiesCatalog = [
    'None',
    'Lactose / Dairy',
    'Peanuts / Nuts',
    'Gluten / Celiac',
    'Soy',
    'Eggs',
    'Shellfish',
  ];

  final Set<String> _selectedHealth = {'None (Medically Fit)'};
  final Set<String> _selectedInjuries = {'None'};
  final Set<String> _selectedAllergies = {'None'};
  bool _initialized = false;

  // §F1 State
  bool _loadingRecord = false;
  bool _savingRecord = false;
  bool _editUnlocked = false;
  String? _unlockExpiresAt;
  bool _isExpired = false;
  bool _hasPendingRequest = false;
  Map<String, dynamic>? _currentRecord;
  List<dynamic> _history = [];

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_initialized) {
      final mp = Provider.of<MemberProvider>(context, listen: false);
      final draft = mp.draftProfile;
      final profile = mp.profile;
      final args =
          ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;

      final h = args?['height'] ?? draft['height'] ?? profile?['height'];
      if (h != null) _heightCtrl.text = h.toString();

      final w = args?['weight'] ?? draft['weight'] ?? profile?['weight'];
      if (w != null) _weightCtrl.text = w.toString();

      final bf = args?['bodyFat'] ?? draft['bodyFat'] ?? profile?['bodyFat'];
      if (bf != null) _bodyFatCtrl.text = bf.toString();

      final fl =
          (args?['fitnessLevel'] ??
                  draft['fitnessLevel'] ??
                  profile?['fitnessLevel'])
              ?.toString()
              .toLowerCase();
      if (fl != null && _levels.contains(fl)) {
        _fitnessLevel = fl;
      }

      final fg = (args?['fitnessGoal'] ?? draft['fitnessGoal'] ?? profile?['fitnessGoal'])
          ?.toString()
          .toLowerCase();
      if (fg != null && _goals.contains(fg)) {
        _fitnessGoal = fg;
      }

      final we = (args?['workoutExperience'] ?? draft['workoutExperience'] ?? profile?['workoutExperience'])
          ?.toString()
          .toLowerCase();
      if (we != null && _experiences.contains(we)) {
        _workoutExperience = we;
      }

      final dp = (args?['dietPreference'] ?? draft['dietPreference'] ?? profile?['dietPreference'])
          ?.toString()
          .toLowerCase();
      if (dp != null && _diets.contains(dp)) {
        _dietPreference = dp;
      }

      _populateChipSet(
        args?['medicalConditions'] ??
            draft['medicalConditions'] ??
            profile?['medicalConditions'],
        _selectedHealth,
        _healthCatalog,
        'None (Medically Fit)',
      );

      _populateChipSet(
        args?['injuries'] ?? draft['injuries'] ?? profile?['injuries'],
        _selectedInjuries,
        _injuriesCatalog,
        'None',
      );

      _populateChipSet(
        args?['allergies'] ?? draft['allergies'] ?? profile?['allergies'],
        _selectedAllergies,
        _allergiesCatalog,
        'None',
      );

      _initialized = true;

      final isSubmitted =
          profile?['profileSubmitted'] == true ||
          Provider.of<AuthProvider>(context, listen: false).user?['profileSubmitted'] == true;
      if (isSubmitted) {
        _loadHealthRecord();
      }
    }
  }

  Future<void> _loadHealthRecord() async {
    setState(() => _loadingRecord = true);
    try {
      final res = await ApiService.getHealthRecord();
      final current = res['currentRecord'] as Map<String, dynamic>?;
      final history = (res['history'] as List<dynamic>?) ?? [];
      final editUnlocked = res['editUnlocked'] == true;
      final isExpired = res['isExpired'] == true;
      final latest = res['latestRequest'] as Map<String, dynamic>?;
      final hasPending = latest != null &&
          (latest['status'] == 'Pending' || latest['status'] == 'pending');

      String? expiresAt;
      if (res['activePermission'] != null && res['activePermission'] is Map) {
        expiresAt = res['activePermission']['unlockExpiresAt']?.toString();
      }

      if (mounted) {
        setState(() {
          _currentRecord = current;
          _history = history;
          _editUnlocked = editUnlocked;
          _unlockExpiresAt = expiresAt;
          _isExpired = isExpired;
          _hasPendingRequest = hasPending;
          _loadingRecord = false;
        });

        if (current != null) {
          final h = current['heightCm'] ?? current['height'];
          if (h != null) _heightCtrl.text = h.toString();

          final w = current['weightKg'] ?? current['weight'];
          if (w != null) _weightCtrl.text = w.toString();

          final bf = current['bodyFatPct'] ?? current['bodyFat'];
          if (bf != null) _bodyFatCtrl.text = bf.toString();

          final fl = current['fitnessLevel']?.toString().toLowerCase();
          if (fl != null && _levels.contains(fl)) _fitnessLevel = fl;

          final fg = (current['goal'] ?? current['fitnessGoal'])?.toString().toLowerCase().replaceAll(' ', '_');
          if (fg != null && _goals.contains(fg)) _fitnessGoal = fg;

          final we = (current['experienceLevel'] ?? current['workoutExperience'])?.toString().toLowerCase();
          if (we != null && _experiences.contains(we)) _workoutExperience = we;

          final dp = current['dietPreference']?.toString().toLowerCase().replaceAll(' ', '_');
          if (dp != null && _diets.contains(dp)) _dietPreference = dp;

          _populateChipSet(
            current['conditions'] ?? current['medicalConditions'],
            _selectedHealth,
            _healthCatalog,
            'None (Medically Fit)',
          );

          _populateChipSet(
            current['injuries'],
            _selectedInjuries,
            _injuriesCatalog,
            'None',
          );

          _populateChipSet(
            current['allergies'],
            _selectedAllergies,
            _allergiesCatalog,
            'None',
          );
        }
      }
    } catch (_) {
      if (mounted) setState(() => _loadingRecord = false);
    }
  }

  void _populateChipSet(
    dynamic rawValue,
    Set<String> targetSet,
    List<String> catalog,
    String noneOption,
  ) {
    if (rawValue == null) return;
    List<String> items = [];
    if (rawValue is List) {
      items = rawValue.map((item) {
        if (item is Map) {
          return (item['name'] ?? item['notes'] ?? item['area'] ?? item.toString()).toString();
        }
        return item.toString();
      }).where((s) => s.trim().isNotEmpty).toList();
    } else {
      final str = rawValue.toString().trim();
      if (str.isEmpty) return;
      items = str
          .split(',')
          .map((s) => s.trim())
          .where((s) => s.isNotEmpty)
          .toList();
    }
    if (items.isNotEmpty) {
      targetSet.clear();
      for (final item in items) {
        final match = catalog.firstWhere(
          (c) => c.toLowerCase() == item.toLowerCase(),
          orElse: () => item,
        );
        targetSet.add(match);
      }
      if (targetSet.isEmpty) {
        targetSet.add(noneOption);
      }
    }
  }

  @override
  void dispose() {
    _heightCtrl.dispose();
    _weightCtrl.dispose();
    _bodyFatCtrl.dispose();
    super.dispose();
  }

  void _toggleChip(Set<String> targetSet, String item, String noneOption) {
    setState(() {
      if (item == noneOption) {
        targetSet.clear();
        targetSet.add(noneOption);
      } else {
        targetSet.remove(noneOption);
        if (targetSet.contains(item)) {
          targetSet.remove(item);
          if (targetSet.isEmpty) targetSet.add(noneOption);
        } else {
          targetSet.add(item);
        }
      }
    });
  }

  String _formatDate(String? iso) {
    if (iso == null || iso.isEmpty) return '';
    try {
      final d = DateTime.parse(iso).toLocal();
      return '${d.day}/${d.month}/${d.year}';
    } catch (_) {
      return iso;
    }
  }

  void _next() {
    if (!_formKey.currentState!.validate()) return;
    if (_fitnessLevel == null) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Select fitness level')));
      return;
    }

    final data = {
      'height': double.parse(_heightCtrl.text.trim()),
      'weight': double.parse(_weightCtrl.text.trim()),
      if (_bodyFatCtrl.text.trim().isNotEmpty)
        'bodyFat': double.parse(_bodyFatCtrl.text.trim()),
      'fitnessLevel': _fitnessLevel,
      'medicalConditions': _selectedHealth.join(', '),
      'allergies': _selectedAllergies.join(', '),
      'injuries': _selectedInjuries.join(', '),
    };

    // Store in MemberProvider
    context.read<MemberProvider>().updateDraft(data);

    final existing =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    final merged = {...?existing, ...data};

    Navigator.pushNamed(context, AppRoutes.goalsInfo, arguments: merged);
  }

  Future<void> _saveHealthUpdate() async {
    if (!_formKey.currentState!.validate()) return;
    if (_fitnessLevel == null) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Select fitness level')));
      return;
    }

    setState(() => _savingRecord = true);
    final scaffold = ScaffoldMessenger.of(context);

    try {
      final payload = <String, dynamic>{
        'heightCm': double.parse(_heightCtrl.text.trim()),
        'weightKg': double.parse(_weightCtrl.text.trim()),
        if (_bodyFatCtrl.text.trim().isNotEmpty)
          'bodyFatPct': double.parse(_bodyFatCtrl.text.trim()),
        'fitnessLevel': _fitnessLevel,
        if (_fitnessGoal != null) 'goal': _fitnessGoal,
        if (_workoutExperience != null) 'experienceLevel': _workoutExperience,
        if (_dietPreference != null) 'dietPreference': _dietPreference,
        'conditions': _selectedHealth.join(', '),
        'injuries': _selectedInjuries.join(', '),
        'allergies': _selectedAllergies.join(', '),
      };

      final res = await ApiService.updateHealthRecord(payload);
      final ver = res['version'] ?? (res['record']?['version']);

      scaffold.showSnackBar(
        SnackBar(content: Text('Health information updated! Version $ver created.')),
      );

      // Refresh global profile and local record state
      if (mounted) {
        await context.read<MemberProvider>().fetchProfile();
        await _loadHealthRecord();
      }
    } catch (e) {
      scaffold.showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _savingRecord = false);
    }
  }

  Widget _buildChipGroup({
    required String title,
    required List<String> options,
    required Set<String> selected,
    required String noneOption,
    bool disabled = false,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 4,
          children: options.map((opt) {
            final isSelected = selected.contains(opt);
            return FilterChip(
              label: Text(opt),
              selected: isSelected,
              onSelected: disabled
                  ? null
                  : (_) => _toggleChip(selected, opt, noneOption),
            );
          }).toList(),
        ),
      ],
    );
  }

  void _showHealthRequestDialog() {
    final reasonCtrl = TextEditingController();
    final areasCtrl = TextEditingController();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Request Health Update'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'Send a request to the Owner to unlock your health information.',
                style: TextStyle(fontSize: 13, color: Colors.grey),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: reasonCtrl,
                decoration: const InputDecoration(
                  labelText: 'Reason for update *',
                  hintText: 'e.g. Doctor recommendation, recovered from injury',
                ),
                maxLines: 2,
              ),
              const SizedBox(height: 12),
              TextField(
                controller: areasCtrl,
                decoration: const InputDecoration(
                  labelText: 'Areas to update (optional)',
                  hintText: 'e.g. Weight, lower back injury',
                ),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () async {
              final reason = reasonCtrl.text.trim();
              if (reason.length < 10 || !RegExp(r'[a-zA-Z]').hasMatch(reason)) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Please write a short reason (at least 10 characters).'),
                  ),
                );
                return;
              }
              final scaffold = ScaffoldMessenger.of(context);
              final nav = Navigator.of(ctx);
              try {
                await ApiService.createHealthRequest(
                  reason,
                  null,
                  areasCtrl.text.trim(),
                );
                nav.pop();
                scaffold.showSnackBar(
                  const SnackBar(
                    content: Text('Request sent'),
                  ),
                );
                await _loadHealthRecord();
              } catch (e) {
                scaffold.showSnackBar(SnackBar(content: Text(e.toString())));
              }
            },
            child: const Text('Submit Request'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final mp = context.watch<MemberProvider>();
    final isSubmitted =
        user?['profileSubmitted'] == true ||
        mp.profile?['profileSubmitted'] == true;

    // Editable if not submitted yet, OR if Owner has unlocked it
    final isEditable = !isSubmitted || _editUnlocked;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          isSubmitted
              ? 'Health Information (v${_currentRecord?['version'] ?? 1})'
              : 'Health Information',
        ),
        actions: [
          if (isSubmitted)
            IconButton(
              icon: const Icon(Icons.refresh),
              onPressed: _loadingRecord ? null : _loadHealthRecord,
              tooltip: 'Refresh',
            ),
        ],
      ),
      body: SafeArea(
        child: _loadingRecord
            ? const Center(child: CircularProgressIndicator())
            : SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: const EdgeInsets.all(16),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // Banner status per §F1
                      if (isSubmitted && _editUnlocked)
                        Container(
                          padding: const EdgeInsets.all(12),
                          margin: const EdgeInsets.only(bottom: 16),
                          decoration: BoxDecoration(
                            color: Colors.green.shade50,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: Colors.green.shade400),
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.lock_open, color: Colors.green),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'Approved. You can update your health information until ${_formatDate(_unlockExpiresAt)}.',
                                  style: TextStyle(
                                    fontWeight: FontWeight.w600,
                                    color: Colors.green.shade900,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        )
                      else if (isSubmitted && _isExpired)
                        Container(
                          padding: const EdgeInsets.all(12),
                          margin: const EdgeInsets.only(bottom: 16),
                          decoration: BoxDecoration(
                            color: Colors.red.shade50,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: Colors.red.shade300),
                          ),
                          child: Row(
                            children: const [
                              Icon(Icons.timer_off, color: Colors.red),
                              SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'Request expired. Send a new request.',
                                  style: TextStyle(
                                    fontWeight: FontWeight.w500,
                                    color: Colors.red,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        )
                      else if (isSubmitted && _hasPendingRequest)
                        Container(
                          padding: const EdgeInsets.all(12),
                          margin: const EdgeInsets.only(bottom: 16),
                          decoration: BoxDecoration(
                            color: Colors.blue.shade50,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: Colors.blue.shade300),
                          ),
                          child: Row(
                            children: const [
                              Icon(Icons.hourglass_top, color: Colors.blue),
                              SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'You have a pending health update request awaiting Owner approval.',
                                  style: TextStyle(
                                    fontWeight: FontWeight.w500,
                                    color: Colors.blue,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        )
                      else if (isSubmitted)
                        Container(
                          padding: const EdgeInsets.all(12),
                          margin: const EdgeInsets.only(bottom: 16),
                          decoration: BoxDecoration(
                            color: Colors.amber.shade50,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: Colors.amber.shade300),
                          ),
                          child: Row(
                            children: const [
                              Icon(Icons.lock, color: Colors.amber),
                              SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'To change your health information, send a request to the Owner.',
                                  style: TextStyle(fontWeight: FontWeight.w500),
                                ),
                              ),
                            ],
                          ),
                        ),

                      TextFormField(
                        controller: _heightCtrl,
                        enabled: isEditable,
                        decoration: const InputDecoration(
                          labelText: 'Height (cm) *',
                          hintText: 'e.g. 170',
                        ),
                        keyboardType: TextInputType.number,
                        validator: (v) => Validators.positiveNumber(v, 'Height'),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _weightCtrl,
                        enabled: isEditable,
                        decoration: const InputDecoration(
                          labelText: 'Weight (kg) *',
                          hintText: 'e.g. 65',
                        ),
                        keyboardType: TextInputType.number,
                        validator: (v) => Validators.positiveNumber(v, 'Weight'),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _bodyFatCtrl,
                        enabled: isEditable,
                        decoration: const InputDecoration(
                          labelText: 'Body Fat % (optional)',
                        ),
                        keyboardType: TextInputType.number,
                        validator: Validators.optionalPositiveNumber,
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<String>(
                        initialValue: _fitnessLevel,
                        decoration: const InputDecoration(
                          labelText: 'Fitness Level *',
                        ),
                        items: _levels
                            .map((l) => DropdownMenuItem(value: l, child: Text(l)))
                            .toList(),
                        onChanged: isEditable
                            ? (v) => setState(() => _fitnessLevel = v)
                            : null,
                      ),

                      // When in submitted mode and unlocked, also allow editing goal, experience, diet
                      if (isSubmitted) ...[
                        const SizedBox(height: 12),
                        DropdownButtonFormField<String>(
                          initialValue: _fitnessGoal,
                          decoration: const InputDecoration(
                            labelText: 'Fitness Goal',
                          ),
                          items: _goals
                              .map((g) => DropdownMenuItem(
                                  value: g,
                                  child: Text(g.replaceAll('_', ' '))))
                              .toList(),
                          onChanged: isEditable
                              ? (v) => setState(() => _fitnessGoal = v)
                              : null,
                        ),
                        const SizedBox(height: 12),
                        DropdownButtonFormField<String>(
                          initialValue: _workoutExperience,
                          decoration: const InputDecoration(
                            labelText: 'Workout Experience',
                          ),
                          items: _experiences
                              .map((e) => DropdownMenuItem(
                                  value: e,
                                  child: Text(e.replaceAll('_', ' '))))
                              .toList(),
                          onChanged: isEditable
                              ? (v) => setState(() => _workoutExperience = v)
                              : null,
                        ),
                        const SizedBox(height: 12),
                        DropdownButtonFormField<String>(
                          initialValue: _dietPreference,
                          decoration: const InputDecoration(
                            labelText: 'Diet Preference',
                          ),
                          items: _diets
                              .map((d) => DropdownMenuItem(
                                  value: d,
                                  child: Text(d.replaceAll('_', ' '))))
                              .toList(),
                          onChanged: isEditable
                              ? (v) => setState(() => _dietPreference = v)
                              : null,
                        ),
                      ],

                      const SizedBox(height: 20),
                      _buildChipGroup(
                        title: 'Medical Conditions',
                        options: _healthCatalog,
                        selected: _selectedHealth,
                        noneOption: 'None (Medically Fit)',
                        disabled: !isEditable,
                      ),
                      const SizedBox(height: 16),
                      _buildChipGroup(
                        title: 'Injuries & Orthopedic Issues',
                        options: _injuriesCatalog,
                        selected: _selectedInjuries,
                        noneOption: 'None',
                        disabled: !isEditable,
                      ),
                      const SizedBox(height: 16),
                      _buildChipGroup(
                        title: 'Allergies & Intolerances',
                        options: _allergiesCatalog,
                        selected: _selectedAllergies,
                        noneOption: 'None',
                        disabled: !isEditable,
                      ),
                      const SizedBox(height: 24),

                      // Action Buttons
                      if (!isSubmitted)
                        ElevatedButton(
                          onPressed: _next,
                          child: const Text('Next: Goals & Diet'),
                        )
                      else if (_editUnlocked)
                        ElevatedButton(
                          onPressed: _savingRecord ? null : _saveHealthUpdate,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.green,
                            foregroundColor: Colors.white,
                          ),
                          child: _savingRecord
                              ? const SizedBox(
                                  height: 20,
                                  width: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : const Text('Save Health Information'),
                        )
                      else if (_hasPendingRequest)
                        ElevatedButton.icon(
                          icon: const Icon(Icons.hourglass_top),
                          label: const Text('Request Pending'),
                          onPressed: null,
                        )
                      else
                        ElevatedButton.icon(
                          icon: const Icon(Icons.edit_note),
                          label: const Text('Request Health Update'),
                          onPressed: _showHealthRequestDialog,
                        ),

                      // Health Version History per §F1
                      if (isSubmitted && _history.isNotEmpty) ...[
                        const SizedBox(height: 32),
                        const Divider(),
                        const Text(
                          'Version History',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 8),
                        ..._history.map((rec) {
                          final ver = rec['version'] ?? 1;
                          final dateStr = _formatDate(rec['effectiveFrom']?.toString() ?? rec['createdAt']?.toString());
                          final reason = rec['reason'] ?? 'Update';
                          final isCurrent = rec['isCurrent'] == true;
                          return Card(
                            margin: const EdgeInsets.symmetric(vertical: 4),
                            child: ListTile(
                              dense: true,
                              title: Text(
                                'Version $ver${isCurrent ? " (Current)" : ""}',
                                style: TextStyle(
                                  fontWeight: isCurrent ? FontWeight.bold : FontWeight.normal,
                                ),
                              ),
                              subtitle: Text('$reason • $dateStr'),
                              trailing: isCurrent
                                  ? const Icon(Icons.check_circle, color: Colors.green, size: 20)
                                  : null,
                            ),
                          );
                        }),
                      ],
                    ],
                  ),
                ),
              ),
      ),
    );
  }
}
