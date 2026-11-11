import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/member_provider.dart';
import '../utils/validators.dart';
import '../utils/constants.dart';

/// Step 1: Personal information. Data is stored in MemberProvider and passed forward.
/// On first submission we go to healthInfo; when editing we pop back.
class MemberProfileScreen extends StatefulWidget {
  const MemberProfileScreen({super.key});

  @override
  State<MemberProfileScreen> createState() => _MemberProfileScreenState();
}

class _MemberProfileScreenState extends State<MemberProfileScreen> {
  final _formKey = GlobalKey<FormState>();

  final _nameCtrl = TextEditingController();
  final _surnameCtrl = TextEditingController();
  final _mobileCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();

  String? _gender;
  DateTime? _dob;
  bool _initialized = false;

  static const _genders = ['male', 'female', 'other'];

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_initialized) {
      final user = Provider.of<AuthProvider>(context, listen: false).user;
      final mp = Provider.of<MemberProvider>(context, listen: false);
      final draft = mp.draftProfile;
      final profile = mp.profile;
      final args =
          ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;

      _nameCtrl.text = (args?['name'] ?? draft['name'] ?? profile?['name'] ?? user?['name'] ?? '').toString();
      _surnameCtrl.text = (args?['surname'] ?? draft['surname'] ?? profile?['surname'] ?? user?['surname'] ?? '').toString();
      _mobileCtrl.text = (args?['mobile'] ?? draft['mobile'] ?? profile?['mobile'] ?? user?['mobile'] ?? '').toString();
      _emailCtrl.text = (args?['email'] ?? draft['email'] ?? profile?['email'] ?? user?['email'] ?? '').toString();
      _addressCtrl.text = (args?['address'] ?? draft['address'] ?? profile?['address'] ?? user?['address'] ?? '').toString();

      _gender = (args?['gender'] ?? draft['gender'] ?? profile?['gender'] ?? user?['gender'])?.toString().toLowerCase();
      if (_gender != null && !_genders.contains(_gender)) {
        _gender = null;
      }

      final dobRaw = args?['dob'] ?? draft['dob'] ?? profile?['dob'] ?? user?['dob'];
      if (dobRaw != null) {
        try {
          _dob = DateTime.parse(dobRaw.toString());
        } catch (_) {}
      }
      _initialized = true;
    }
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _surnameCtrl.dispose();
    _mobileCtrl.dispose();
    _emailCtrl.dispose();
    _addressCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _dob ?? DateTime(now.year - 20),
      firstDate: DateTime(1940),
      lastDate: DateTime(now.year - 10),
    );
    if (picked != null) setState(() => _dob = picked);
  }

  void _next() {
    if (!_formKey.currentState!.validate()) return;
    if (_dob == null) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Select date of birth')));
      return;
    }
    if (_gender == null) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Select gender')));
      return;
    }

    final data = {
      'name': _nameCtrl.text.trim(),
      'surname': _surnameCtrl.text.trim(),
      'mobile': _mobileCtrl.text.trim(),
      'email': _emailCtrl.text.trim(),
      'address': _addressCtrl.text.trim(),
      'gender': _gender,
      'dob': _dob!.toIso8601String(),
    };

    // Store centrally in MemberProvider
    context.read<MemberProvider>().updateDraft(data);

    final existing =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;
    final merged = {...?existing, ...data};

    Navigator.pushNamed(context, AppRoutes.healthInfo, arguments: merged);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Personal Information')),
      body: SafeArea(
        child: SingleChildScrollView(
          physics: const BouncingScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextFormField(
                  controller: _nameCtrl,
                  decoration: const InputDecoration(labelText: 'First Name *'),
                  validator: (v) => Validators.required(v, 'First name'),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _surnameCtrl,
                  decoration: const InputDecoration(labelText: 'Last Name'),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _mobileCtrl,
                  decoration: const InputDecoration(labelText: 'Mobile *'),
                  keyboardType: TextInputType.phone,
                  validator: Validators.mobile,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _emailCtrl,
                  decoration: const InputDecoration(labelText: 'Email'),
                  keyboardType: TextInputType.emailAddress,
                  validator: Validators.email,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _addressCtrl,
                  decoration: const InputDecoration(labelText: 'Address'),
                  maxLines: 2,
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: _gender,
                  decoration: const InputDecoration(labelText: 'Gender *'),
                  items: _genders
                      .map((g) => DropdownMenuItem(value: g, child: Text(g)))
                      .toList(),
                  onChanged: (v) => setState(() => _gender = v),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Text(_dob == null
                          ? 'Date of Birth: Not selected *'
                          : 'Date of Birth: ${_dob!.toLocal().toString().split(' ')[0]}'),
                    ),
                    TextButton(
                        onPressed: _pickDob, child: const Text('Pick Date')),
                  ],
                ),
                const SizedBox(height: 24),
                ElevatedButton(
                    onPressed: _next, child: const Text('Next: Health Info')),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
