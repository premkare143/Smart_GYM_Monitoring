import 'package:flutter/material.dart';

/// Single source of truth design tokens for the Smart Gym Member App.
/// Mirrors frontend/src/styles/tokens.css.
abstract class AppTokens {
  // Core Brand & Surfaces
  static const Color charcoal = Color(0xFF171B20);
  static const Color graphite = Color(0xFF242A31);
  static const Color graphiteHover = Color(0xFF2E3640);
  static const Color white = Color(0xFFFFFFFF);
  static const Color offWhite = Color(0xFFF5F6F3);
  static const Color surfaceAlt = Color(0xFFEEF0EC);

  // Accent: Fitness Green
  static const Color accent = Color(0xFFA3D65C);
  static const Color accentHover = Color(0xFF92C749);
  static const Color accentActive = Color(0xFF84B83E);
  static const Color accentTextLight = Color(0xFF3F6212);
  static const Color accentSoft = Color(0xFFEDF6DE);
  static const Color accentBorder = Color(0xFFC5E199);

  // Neutrals
  static const Color neutralGrey = Color(0xFF858D95);
  static const Color border = Color(0xFFD6DAE0);
  static const Color borderSubtle = Color(0xFFE4E7EC);

  // Text
  static const Color textPrimary = Color(0xFF171B20);
  static const Color textMuted = Color(0xFF4A525A);
  static const Color textOnDark = Color(0xFFFFFFFF);
  static const Color textMutedOnDark = Color(0xFFB8C0C8);
  static const Color textOnAccent = Color(0xFF171B20);

  // Semantic Status Colors
  static const Color success = Color(0xFF237A42);
  static const Color successBg = Color(0xFFE6F4EA);
  static const Color successText = Color(0xFF1E6B3A);
  static const Color successBorder = Color(0xFFB7E0C4);

  static const Color warning = Color(0xFFB46E00);
  static const Color warningBg = Color(0xFFFEF3D6);
  static const Color warningText = Color(0xFF8A5300);
  static const Color warningBorder = Color(0xFFF5D98E);

  static const Color error = Color(0xFFB92D2D);
  static const Color errorBg = Color(0xFFFDE8E8);
  static const Color errorText = Color(0xFFA12626);
  static const Color errorBorder = Color(0xFFF4B8B8);

  static const Color info = Color(0xFF2367B8);
  static const Color infoBg = Color(0xFFE8F1FB);
  static const Color infoText = Color(0xFF1B5599);
  static const Color infoBorder = Color(0xFFBDD5F2);

  static const Color pending = Color(0xFF5E6670);
  static const Color pendingBg = Color(0xFFECEEF1);
  static const Color pendingText = Color(0xFF4A525A);
  static const Color pendingBorder = Color(0xFFD6DAE0);

  // Typography
  static const String fontFamily = 'Inter';
  static const double textXs = 12;
  static const double textSm = 14;
  static const double textBase = 16; // 16sp mobile body
  static const double textLg = 20;
  static const double textXl = 24;
  static const double text2xl = 32;

  // Spacing (8px base grid)
  static const double space1 = 4;
  static const double space2 = 8;
  static const double space3 = 12;
  static const double space4 = 16;
  static const double space5 = 20;
  static const double space6 = 24;
  static const double space8 = 32;

  // Distinct Radii by Component Purpose
  static const double radiusInput = 8;
  static const double radiusButton = 10;
  static const double radiusCard = 12;
  static const double radiusDialog = 16;
  static const double radiusPill = 999;

  // Touch Targets & Layout
  static const double minTouchTarget = 48;
  static const double maxContentWidth = 600;

  // Motion
  static const Duration durationFast = Duration(milliseconds: 120);
  static const Duration durationNormal = Duration(milliseconds: 160);
  static const Duration durationSlow = Duration(milliseconds: 200);
}
