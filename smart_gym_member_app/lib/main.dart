import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'providers/auth_provider.dart';
import 'providers/member_provider.dart';
import 'utils/constants.dart';
import 'utils/routes.dart';
import 'theme/design_flag.dart';
import 'theme/app_theme.dart';
import 'theme/design_wrapper.dart';


void main() {
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => MemberProvider()),
      ],
      child: const SmartGymApp(),
    ),
  );
}

class SmartGymApp extends StatelessWidget {
  const SmartGymApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Smart Gym Member',
      debugShowCheckedModeBanner: false,
      theme: kUseNewDesign ? AppTheme.light : null,
      darkTheme: null,
      builder: kUseNewDesign
          ? (context, child) => DesignWrapper(child: child)
          : null,
      onGenerateRoute: generateRoute,
      home: const _Splash(),
    );
  }
}

/// Checks for an existing token. If found, goes to Dashboard; else Login.
class _Splash extends StatefulWidget {
  const _Splash();

  @override
  State<_Splash> createState() => _SplashState();
}

class _SplashState extends State<_Splash> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _check();
    });
  }

  Future<void> _check() async {
    try {
      final auth = context.read<AuthProvider>();
      final hasToken = await auth.tryRestoreSession().timeout(
        const Duration(seconds: 2),
        onTimeout: () => false,
      );
      if (!mounted) return;
      if (hasToken) {
        Navigator.pushReplacementNamed(context, AppRoutes.dashboard);
      } else {
        Navigator.pushReplacementNamed(context, AppRoutes.login);
      }
    } catch (_) {
      if (!mounted) return;
      Navigator.pushReplacementNamed(context, AppRoutes.login);
    }
  }

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: Colors.white,
      body: Center(child: CircularProgressIndicator()),
    );
  }
}
