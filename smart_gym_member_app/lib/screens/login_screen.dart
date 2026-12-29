import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/member_provider.dart';
import '../theme/app_icons.dart';
import '../theme/app_tokens.dart';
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
      backgroundColor: AppTokens.charcoal,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            // Native dark brand header
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 36, 24, 28),
              child: SizedBox(
                width: double.infinity,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const BrandMarkIcon(size: 48),
                    const SizedBox(height: 20),
                    const Text(
                      'Smart Gym',
                      style: TextStyle(
                        fontFamily: AppTokens.fontFamily,
                        fontSize: 28,
                        fontWeight: FontWeight.w600,
                        color: AppTokens.textOnDark,
                        letterSpacing: -0.5,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Sign in to view your workout, diet plan, and membership.',
                      style: TextStyle(
                        fontFamily: AppTokens.fontFamily,
                        fontSize: 15,
                        height: 1.45,
                        color: AppTokens.textMutedOnDark,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            // Clean white native form sheet
            Expanded(
              child: Container(
                width: double.infinity,
                decoration: const BoxDecoration(
                  color: AppTokens.offWhite,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                ),
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(24, 32, 24, 24),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Text(
                          'Member Login',
                          style: TextStyle(
                            fontFamily: AppTokens.fontFamily,
                            fontSize: 20,
                            fontWeight: FontWeight.w600,
                            color: AppTokens.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Enter the credentials provided by your gym.',
                          style: TextStyle(
                            fontFamily: AppTokens.fontFamily,
                            fontSize: 14,
                            color: AppTokens.textMuted,
                          ),
                        ),
                        const SizedBox(height: 24),
                        TextFormField(
                          controller: _userIdCtrl,
                          keyboardType: TextInputType.phone,
                          textInputAction: TextInputAction.next,
                          decoration: const InputDecoration(
                            labelText: 'Member ID',
                            prefixIcon: Icon(AppIcons.profile),
                          ),
                          validator: (v) => (v == null || v.trim().isEmpty)
                              ? 'Enter your member ID'
                              : null,
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _passwordCtrl,
                          textInputAction: TextInputAction.done,
                          onFieldSubmitted: (_) => loading ? null : _submit(),
                          decoration: InputDecoration(
                            labelText: 'Password',
                            prefixIcon: const Icon(AppIcons.lock),
                            suffixIcon: Semantics(
                              label: _obscure
                                  ? 'Show password'
                                  : 'Hide password',
                              button: true,
                              child: IconButton(
                                icon: Icon(
                                  _obscure
                                      ? AppIcons.visibility
                                      : AppIcons.visibilityOff,
                                ),
                                onPressed: () =>
                                    setState(() => _obscure = !_obscure),
                              ),
                            ),
                          ),
                          obscureText: _obscure,
                          validator: (v) => (v == null || v.isEmpty)
                              ? 'Enter your password'
                              : null,
                        ),
                        const SizedBox(height: 28),
                        SizedBox(
                          height: 52,
                          child: loading
                              ? const Center(child: CircularProgressIndicator())
                              : ElevatedButton(
                                  onPressed: _submit,
                                  child: const Text(
                                    'Login',
                                    style: TextStyle(fontSize: 16),
                                  ),
                                ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
