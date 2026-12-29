import 'package:flutter/material.dart';
import 'app_tokens.dart';

/// Semantic colour palette backed by AppTokens (single source of truth).
abstract class AppColors {
  static const Color charcoal = AppTokens.charcoal;
  static const Color graphite = AppTokens.graphite;
  static const Color white = AppTokens.white;
  static const Color offWhite = AppTokens.offWhite;
  static const Color surfaceAlt = AppTokens.surfaceAlt;

  static const Color accent = AppTokens.accent;
  static const Color accentHover = AppTokens.accentHover;
  static const Color accentTextLight = AppTokens.accentTextLight;
  static const Color accentSoft = AppTokens.accentSoft;
  static const Color accentBorder = AppTokens.accentBorder;

  static const Color neutralGrey = AppTokens.neutralGrey;
  static const Color border = AppTokens.border;
  static const Color borderSubtle = AppTokens.borderSubtle;

  static const Color textPrimary = AppTokens.textPrimary;
  static const Color textMuted = AppTokens.textMuted;
  static const Color textOnDark = AppTokens.textOnDark;
  static const Color textMutedOnDark = AppTokens.textMutedOnDark;
  static const Color textOnAccent = AppTokens.textOnAccent;

  static const Color success = AppTokens.success;
  static const Color successBg = AppTokens.successBg;
  static const Color successText = AppTokens.successText;
  static const Color successBorder = AppTokens.successBorder;

  static const Color warning = AppTokens.warning;
  static const Color warningBg = AppTokens.warningBg;
  static const Color warningText = AppTokens.warningText;
  static const Color warningBorder = AppTokens.warningBorder;

  static const Color error = AppTokens.error;
  static const Color errorBg = AppTokens.errorBg;
  static const Color errorText = AppTokens.errorText;
  static const Color errorBorder = AppTokens.errorBorder;

  static const Color info = AppTokens.info;
  static const Color infoBg = AppTokens.infoBg;
  static const Color infoText = AppTokens.infoText;
  static const Color infoBorder = AppTokens.infoBorder;

  static const Color pending = AppTokens.pending;
  static const Color pendingBg = AppTokens.pendingBg;
  static const Color pendingText = AppTokens.pendingText;
  static const Color pendingBorder = AppTokens.pendingBorder;
}
