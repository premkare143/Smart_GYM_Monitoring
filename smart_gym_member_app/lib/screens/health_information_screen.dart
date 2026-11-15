import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/member_provider.dart';
import '../services/api_service.dart';
import '../utils/validators.dart';
import '../utils/constants.dart';

/// Step 2: Health information with standardized chip catalogs to eliminate manual typing.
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

      // Populate chips from comma-separated strings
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
    final weightCtrl = TextEditingController(text: _weightCtrl.text);
    final injuriesCtrl = TextEditingController(
      text: _selectedInjuries.join(', '),
    );
    final conditionsCtrl = TextEditingController(
      text: _selectedHealth.join(', '),
    );

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Request Health Update'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'Submit health updates to the Owner for approval.',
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
                controller: weightCtrl,
                decoration: const InputDecoration(labelText: 'New Weight (kg)'),
                keyboardType: TextInputType.number,
              ),
              const SizedBox(height: 12),
              TextField(
                controller: injuriesCtrl,
                decoration: const InputDecoration(
                  labelText: 'Injuries (e.g. Lower back pain, None)',
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: conditionsCtrl,
                decoration: const InputDecoration(
                  labelText: 'Medical Conditions',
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
              if (reason.isEmpty) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Please enter a reason')),
                );
                return;
              }
              final scaffold = ScaffoldMessenger.of(context);
              final nav = Navigator.of(ctx);
              try {
                final proposed = <String, dynamic>{};
                if (weightCtrl.text.trim().isNotEmpty) {
                  proposed['weightKg'] = double.tryParse(
                    weightCtrl.text.trim(),
                  );
                }
                if (injuriesCtrl.text.trim().isNotEmpty) {
                  proposed['injuries'] = injuriesCtrl.text.trim();
                }
                if (conditionsCtrl.text.trim().isNotEmpty) {
                  proposed['medicalConditions'] = conditionsCtrl.text.trim();
                }
                await ApiService.createHealthRequest(reason, proposed);
                nav.pop();
                scaffold.showSnackBar(
                  const SnackBar(
                    content: Text('Health update request sent to Owner!'),
                  ),
                );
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
    final isLocked =
        user?['profileSubmitted'] == true ||
        mp.profile?['profileSubmitted'] == true;

    return Scaffold(
      appBar: AppBar(title: const Text('Health Information')),
      body: SafeArea(
        child: SingleChildScrollView(
          physics: const BouncingScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (isLocked)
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
                  enabled: !isLocked,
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
                  enabled: !isLocked,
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
                  enabled: !isLocked,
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
                  onChanged: isLocked
                      ? null
                      : (v) => setState(() => _fitnessLevel = v),
                ),
                const SizedBox(height: 20),
                _buildChipGroup(
                  title: 'Medical Conditions',
                  options: _healthCatalog,
                  selected: _selectedHealth,
                  noneOption: 'None (Medically Fit)',
                  disabled: isLocked,
                ),
                const SizedBox(height: 16),
                _buildChipGroup(
                  title: 'Injuries & Orthopedic Issues',
                  options: _injuriesCatalog,
                  selected: _selectedInjuries,
                  noneOption: 'None',
                  disabled: isLocked,
                ),
                const SizedBox(height: 16),
                _buildChipGroup(
                  title: 'Allergies & Intolerances',
                  options: _allergiesCatalog,
                  selected: _selectedAllergies,
                  noneOption: 'None',
                  disabled: isLocked,
                ),
                const SizedBox(height: 24),
                if (!isLocked)
                  ElevatedButton(
                    onPressed: _next,
                    child: const Text('Next: Goals & Diet'),
                  )
                else
                  ElevatedButton.icon(
                    icon: const Icon(Icons.edit_note),
                    label: const Text('Request Health Update'),
                    onPressed: _showHealthRequestDialog,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
