import 'package:flutter/material.dart';
import 'app_colors.dart';

/// Wraps every screen with an attractive background gradient, a subtle top accent strip,
/// and responsive centering on wide displays without touching any individual screen code.
class DesignWrapper extends StatelessWidget {
  final Widget? child;
  const DesignWrapper({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    if (child == null) return const SizedBox.shrink();

    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            AppColors.skyBackground,
            Color(0xFFFFFFFF),
          ],
        ),
      ),
      child: Column(
        children: [
          // Top subtle gradient accent strip (2.5px) under status bar
          Container(
            height: 2.5,
            width: double.infinity,
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  AppColors.navy,
                  AppColors.deepBlue,
                  AppColors.teal,
                ],
              ),
            ),
          ),
          // Centered content with maximum readable width on tablets / wide monitors
          Expanded(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 720),
                child: child!,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
