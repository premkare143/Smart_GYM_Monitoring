import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/member_provider.dart';
import '../utils/constants.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _userIdCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  bool _obscure = true;

  @override
  void dispose() {
    _userIdCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final auth = context.read<AuthProvider>();
    try {
      await auth.login(_userIdCtrl.text.trim(), _passwordCtrl.text);
      if (!mounted) return;
      final user = auth.user!;
      // Only members use this app
      if (user['role'] != 'member') {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Only member accounts can use this app.'),
          ),
        );
        context.read<MemberProvider>().reset();
        await auth.logout();
        return;
      }

      final memberProvider = context.read<MemberProvider>();
      memberProvider.reset();

      if (user['isTemporaryPassword'] == true) {
        Navigator.pushReplacementNamed(context, AppRoutes.changePassword);
        return;
      }

      final submitted = user['profileSubmitted'] == true;
      if (!submitted) {
        memberProvider.updateDraft({
          'name': user['name'] ?? '',
          'surname': user['surname'] ?? '',
          'mobile': user['mobile'] ?? '',
          'email': user['email'] ?? '',
          'gender': user['gender'] ?? '',
        });
      }
      Navigator.pushReplacementNamed(
        context,
        submitted ? AppRoutes.dashboard : AppRoutes.personalInfo,
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    }
  }

  @override
  Widget build(BuildContext context) {
    final loading = context.watch<AuthProvider>().loading;
    return Scaffold(
      appBar: AppBar(title: const Text('Smart Gym – Member Login')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              TextFormField(
                controller: _userIdCtrl,
                decoration: const InputDecoration(labelText: 'Member ID'),
                validator: (v) => (v == null || v.trim().isEmpty)
                    ? 'Enter your member ID'
                    : null,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _passwordCtrl,
                decoration: InputDecoration(
                  labelText: 'Password',
                  suffixIcon: IconButton(
                    icon: Icon(
                      _obscure ? Icons.visibility : Icons.visibility_off,
                    ),
                    onPressed: () => setState(() => _obscure = !_obscure),
                  ),
                ),
                obscureText: _obscure,
                validator: (v) =>
                    (v == null || v.isEmpty) ? 'Enter your password' : null,
              ),
              const SizedBox(height: 24),
              loading
                  ? const CircularProgressIndicator()
                  : ElevatedButton(
                      onPressed: _submit,
                      child: const Text('Login'),
                    ),
            ],
          ),
        ),
      ),
    );
  }
}
