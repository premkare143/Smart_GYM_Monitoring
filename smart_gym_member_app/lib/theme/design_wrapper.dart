import 'package:flutter/material.dart';
import 'app_tokens.dart';

/// Wraps the MaterialApp tree:
/// - Clamps system text scale up to 1.3 to prevent overflow
/// - Applies a centered max content width on wide screens / tablets
/// - Preserves MediaQuery.disableAnimations for reduced motion
class DesignWrapper extends StatelessWidget {
  final Widget? child;

  const DesignWrapper({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final media = MediaQuery.of(context);
    final clampedTextScaler = media.textScaler.clamp(
      minScaleFactor: 1.0,
      maxScaleFactor: 1.3,
    );

    final content = child ?? const SizedBox.shrink();

    return MediaQuery(
      data: media.copyWith(textScaler: clampedTextScaler),
      child: ColoredBox(
        color: AppTokens.offWhite,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              maxWidth: AppTokens.maxContentWidth,
            ),
            child: content,
          ),
        ),
      ),
    );
  }
}
