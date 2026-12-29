import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/member_provider.dart';
import '../services/api_service.dart';
import '../theme/app_icons.dart';
import '../theme/app_tokens.dart';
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
  bool _editUnlocked = false;
  bool _saving = false;

  static const _genders = ['male', 'female', 'other'];

  Future<void> _checkUnlockStatus() async {
    try {
      final res = await ApiService.get('/member/change-requests');
      final list =
          (res['changeRequests'] ?? res['requests'] ?? []) as List<dynamic>;
      bool unlocked = false;
      for (final item in list) {
        final cr = item as Map<String, dynamic>;
        if (cr['type']?.toString() != 'personal') continue;
        final status = cr['status']?.toString().toLowerCase();
        final consumed = cr['consumedAt'];
        if (status == 'approved' &&
            cr['editUnlocked'] == true &&
            consumed == null) {
          unlocked = true;
          break;
        }
      }
      if (mounted) {
        setState(() {
          _editUnlocked = unlocked;
        });
      }
    } catch (_) {}
  }

  Future<void> _savePersonalInfo() async {
    if (!_formKey.currentState!.validate()) return;
    if (_dob == null || _gender == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select date of birth and gender')),
      );
      return;
    }
    setState(() => _saving = true);
    try {
      final data = {
        'name': _nameCtrl.text.trim(),
        'surname': _surnameCtrl.text.trim(),
        'mobile': _mobileCtrl.text.trim(),
        'email': _emailCtrl.text.trim(),
        'address': _addressCtrl.text.trim(),
        'gender': _gender,
        'dob': _dob!.toIso8601String(),
        'consumePersonalUnlock': true,
      };
      await ApiService.updateProfile(data);
      if (!mounted) return;
      context.read<MemberProvider>().updateDraft(data);
      setState(() {
        _editUnlocked = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Personal information updated and locked again.'),
        ),
      );
      await _checkUnlockStatus();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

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

      _nameCtrl.text =
          (args?['name'] ??
                  draft['name'] ??
                  profile?['name'] ??
                  user?['name'] ??
                  '')
              .toString();
      _surnameCtrl.text =
          (args?['surname'] ??
                  draft['surname'] ??
                  profile?['surname'] ??
                  user?['surname'] ??
                  '')
              .toString();
      _mobileCtrl.text =
          (args?['mobile'] ??
                  draft['mobile'] ??
                  profile?['mobile'] ??
                  user?['mobile'] ??
                  '')
              .toString();
      _emailCtrl.text =
          (args?['email'] ??
                  draft['email'] ??
                  profile?['email'] ??
                  user?['email'] ??
                  '')
              .toString();
      _addressCtrl.text =
          (args?['address'] ??
                  draft['address'] ??
                  profile?['address'] ??
                  user?['address'] ??
                  '')
              .toString();

      _gender =
          (args?['gender'] ??
                  draft['gender'] ??
                  profile?['gender'] ??
                  user?['gender'])
              ?.toString()
              .toLowerCase();
      if (_gender != null && !_genders.contains(_gender)) {
        _gender = null;
      }

      final dobRaw =
          args?['dob'] ?? draft['dob'] ?? profile?['dob'] ?? user?['dob'];
      if (dobRaw != null) {
        try {
          _dob = DateTime.parse(dobRaw.toString());
        } catch (_) {}
      }
      _initialized = true;
      _checkUnlockStatus();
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

  Future<void> _requestPersonalEdit() async {
    final reasonCtrl = TextEditingController();
    bool submitting = false;
    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setD) => AlertDialog(
          title: const Text('Request Personal Info Edit'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'To change your personal information, send a request to the Owner. After approval, you can edit once.',
                style: TextStyle(fontSize: 13),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: reasonCtrl,
                decoration: const InputDecoration(
                  labelText: 'Reason (at least 10 characters) *',
                  border: OutlineInputBorder(),
                ),
                maxLines: 3,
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
                      final reason = reasonCtrl.text.trim();
                      if (reason.length < 10 ||
                          !RegExp(r'[a-zA-Z]').hasMatch(reason)) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text(
                              'Please write a short reason (at least 10 characters).',
                            ),
                          ),
                        );
                        return;
                      }
                      setD(() => submitting = true);
                      final scaffold = ScaffoldMessenger.of(context);
                      final nav = Navigator.of(ctx);
                      try {
                        await ApiService.post('/member/change-requests', {
                          'type': 'personal',
                          'reason': reason,
                        });
                        nav.pop();
                        scaffold.showSnackBar(
                          const SnackBar(content: Text('Request sent')),
                        );
                      } catch (e) {
                        setD(() => submitting = false);
                        scaffold.showSnackBar(
                          SnackBar(content: Text(e.toString())),
                        );
                      }
                    },
              child: submitting
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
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
    final mp = context.watch<MemberProvider>();
    final user = context.watch<AuthProvider>().user;
    final bool isSubmitted =
        (mp.profile?['profileSubmitted'] == true) ||
        (user?['profileSubmitted'] == true);
    final bool isLocked = isSubmitted && !_editUnlocked;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Personal Information'),
        actions: [
          IconButton(
            onPressed: _checkUnlockStatus,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          physics: const BouncingScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (isSubmitted && _editUnlocked)
                  Container(
                    padding: const EdgeInsets.all(14),
                    margin: const EdgeInsets.only(bottom: 16),
                    decoration: BoxDecoration(
                      color: AppTokens.successBg,
                      border: Border.all(color: AppTokens.successBorder),
                      borderRadius: BorderRadius.circular(
                        AppTokens.radiusInput,
                      ),
                    ),
                    child: const Row(
                      children: [
                        Icon(AppIcons.unlock, color: AppTokens.successText),
                        SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'Approved. You can update your personal information once.',
                            style: TextStyle(
                              fontFamily: AppTokens.fontFamily,
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              color: AppTokens.successText,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                if (isLocked)
                  Container(
                    padding: const EdgeInsets.all(14),
                    margin: const EdgeInsets.only(bottom: 16),
                    decoration: BoxDecoration(
                      color: AppTokens.warningBg,
                      border: Border.all(color: AppTokens.warningBorder),
                      borderRadius: BorderRadius.circular(
                        AppTokens.radiusInput,
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Row(
                          children: [
                            Icon(AppIcons.lock, color: AppTokens.warningText),
                            SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                'To change your personal information, send a request to the Owner.',
                                style: TextStyle(
                                  fontFamily: AppTokens.fontFamily,
                                  fontSize: 14,
                                  fontWeight: FontWeight.w500,
                                  color: AppTokens.warningText,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        OutlinedButton(
                          onPressed: _requestPersonalEdit,
                          child: const Text(
                            'Request to edit personal information',
                          ),
                        ),
                      ],
                    ),
                  ),
                TextFormField(
                  controller: _nameCtrl,
                  readOnly: isLocked,
                  enabled: !isLocked,
                  decoration: const InputDecoration(labelText: 'First Name *'),
                  validator: (v) => Validators.required(v, 'First name'),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _surnameCtrl,
                  readOnly: isLocked,
                  enabled: !isLocked,
                  decoration: const InputDecoration(labelText: 'Last Name'),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _mobileCtrl,
                  readOnly: isLocked,
                  enabled: !isLocked,
                  decoration: const InputDecoration(labelText: 'Mobile *'),
                  keyboardType: TextInputType.phone,
                  validator: Validators.mobile,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _emailCtrl,
                  readOnly: isLocked,
                  enabled: !isLocked,
                  decoration: const InputDecoration(labelText: 'Email'),
                  keyboardType: TextInputType.emailAddress,
                  validator: Validators.email,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _addressCtrl,
                  readOnly: isLocked,
                  enabled: !isLocked,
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
                  onChanged: isLocked
                      ? null
                      : (v) => setState(() => _gender = v),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        _dob == null
                            ? 'Date of Birth: Not selected *'
                            : 'Date of Birth: ${_dob!.toLocal().toString().split(' ')[0]}',
                      ),
                    ),
                    TextButton(
                      onPressed: isLocked ? null : _pickDob,
                      child: const Text('Pick Date'),
                    ),
                  ],
                ),
                const SizedBox(height: 24),
                if (isSubmitted && _editUnlocked) ...[
                  ElevatedButton(
                    onPressed: _saving ? null : _savePersonalInfo,
                    child: _saving
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Text('Save Personal Info'),
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton(
                    onPressed: () =>
                        Navigator.pushNamed(context, AppRoutes.healthInfo),
                    child: const Text('View Health Info'),
                  ),
                ] else
                  ElevatedButton(
                    onPressed: _next,
                    child: Text(
                      isLocked ? 'View Health Info' : 'Next: Health Info',
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
