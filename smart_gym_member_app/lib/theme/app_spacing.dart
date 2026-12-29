import 'package:flutter/widgets.dart';
import 'app_tokens.dart';

/// Spacing and corner-radius helpers mirroring tokens.css.
abstract class AppSpacing {
  static const double xxs = AppTokens.space1; // 4
  static const double xs = AppTokens.space2;  // 8
  static const double sm = AppTokens.space3;  // 12
  static const double md = AppTokens.space4;  // 16
  static const double lg = AppTokens.space5;  // 20
  static const double xl = AppTokens.space6;  // 24
  static const double xxl = AppTokens.space8; // 32

  static const EdgeInsets screenPadding = EdgeInsets.all(AppTokens.space4);
  static const EdgeInsets cardPadding = EdgeInsets.all(AppTokens.space4);

  static const double radiusInput = AppTokens.radiusInput;   // 8
  static const double radiusButton = AppTokens.radiusButton; // 10
  static const double radiusCard = AppTokens.radiusCard;     // 12
  static const double radiusDialog = AppTokens.radiusDialog; // 16
  static const double radiusPill = AppTokens.radiusPill;     // 999
}
