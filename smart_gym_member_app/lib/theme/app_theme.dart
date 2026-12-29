import 'package:flutter/material.dart';
import 'app_tokens.dart';

/// Material 3 theme built exclusively from AppTokens.
/// Off-white workspace, Deep Charcoal app bar, Fitness Green primary actions
/// with Charcoal text, distinct radii per component purpose.
abstract class AppTheme {
  static ThemeData get light {
    const colorScheme = ColorScheme(
      brightness: Brightness.light,
      primary: AppTokens.accent,
      onPrimary: AppTokens.textOnAccent,
      primaryContainer: AppTokens.accentSoft,
      onPrimaryContainer: AppTokens.accentTextLight,
      secondary: AppTokens.charcoal,
      onSecondary: AppTokens.textOnDark,
      secondaryContainer: AppTokens.surfaceAlt,
      onSecondaryContainer: AppTokens.textPrimary,
      tertiary: AppTokens.info,
      onTertiary: AppTokens.white,
      error: AppTokens.error,
      onError: AppTokens.white,
      errorContainer: AppTokens.errorBg,
      onErrorContainer: AppTokens.errorText,
      surface: AppTokens.white,
      onSurface: AppTokens.textPrimary,
      onSurfaceVariant: AppTokens.textMuted,
      outline: AppTokens.border,
      outlineVariant: AppTokens.borderSubtle,
      shadow: Color(0x1F171B20),
      scrim: Color(0x8F171B20),
      inverseSurface: AppTokens.charcoal,
      onInverseSurface: AppTokens.textOnDark,
      inversePrimary: AppTokens.accent,
    );

    const textTheme = TextTheme(
      displaySmall: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.text2xl,
        fontWeight: FontWeight.w600,
        height: 1.25,
        letterSpacing: -0.5,
        color: AppTokens.textPrimary,
      ),
      headlineSmall: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.textXl,
        fontWeight: FontWeight.w600,
        height: 1.25,
        letterSpacing: -0.3,
        color: AppTokens.textPrimary,
      ),
      titleLarge: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.textLg,
        fontWeight: FontWeight.w600,
        height: 1.3,
        color: AppTokens.textPrimary,
      ),
      titleMedium: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.textBase,
        fontWeight: FontWeight.w600,
        height: 1.4,
        color: AppTokens.textPrimary,
      ),
      titleSmall: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.textSm,
        fontWeight: FontWeight.w600,
        height: 1.4,
        color: AppTokens.textPrimary,
      ),
      bodyLarge: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.textBase,
        fontWeight: FontWeight.w400,
        height: 1.5,
        color: AppTokens.textPrimary,
      ),
      bodyMedium: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.textSm,
        fontWeight: FontWeight.w400,
        height: 1.5,
        color: AppTokens.textPrimary,
      ),
      bodySmall: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.textXs,
        fontWeight: FontWeight.w400,
        height: 1.4,
        color: AppTokens.textMuted,
      ),
      labelLarge: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.textSm,
        fontWeight: FontWeight.w600,
        height: 1.25,
        color: AppTokens.textPrimary,
      ),
      labelMedium: TextStyle(
        fontFamily: AppTokens.fontFamily,
        fontSize: AppTokens.textXs,
        fontWeight: FontWeight.w500,
        height: 1.25,
        color: AppTokens.textMuted,
      ),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      fontFamily: AppTokens.fontFamily,
      textTheme: textTheme,
      scaffoldBackgroundColor: AppTokens.offWhite,
      appBarTheme: const AppBarTheme(
        backgroundColor: AppTokens.charcoal,
        foregroundColor: AppTokens.textOnDark,
        elevation: 0,
        scrolledUnderElevation: 2,
        centerTitle: false,
        titleTextStyle: TextStyle(
          fontFamily: AppTokens.fontFamily,
          fontSize: AppTokens.textLg,
          fontWeight: FontWeight.w600,
          color: AppTokens.textOnDark,
        ),
        iconTheme: IconThemeData(color: AppTokens.textOnDark),
      ),
      cardTheme: CardThemeData(
        color: AppTokens.white,
        elevation: 0,
        margin: const EdgeInsets.only(bottom: AppTokens.space3),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusCard),
          side: const BorderSide(color: AppTokens.borderSubtle),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppTokens.accent,
          foregroundColor: AppTokens.textOnAccent,
          disabledBackgroundColor: AppTokens.surfaceAlt,
          disabledForegroundColor: AppTokens.neutralGrey,
          elevation: 0,
          minimumSize: const Size(0, AppTokens.minTouchTarget),
          padding: const EdgeInsets.symmetric(
            horizontal: AppTokens.space4,
            vertical: AppTokens.space3,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppTokens.radiusButton),
          ),
          textStyle: const TextStyle(
            fontFamily: AppTokens.fontFamily,
            fontSize: AppTokens.textSm,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppTokens.textPrimary,
          side: const BorderSide(color: AppTokens.border),
          minimumSize: const Size(0, AppTokens.minTouchTarget),
          padding: const EdgeInsets.symmetric(
            horizontal: AppTokens.space4,
            vertical: AppTokens.space3,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppTokens.radiusButton),
          ),
          textStyle: const TextStyle(
            fontFamily: AppTokens.fontFamily,
            fontSize: AppTokens.textSm,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: AppTokens.accentTextLight,
          minimumSize: const Size(0, AppTokens.minTouchTarget),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppTokens.radiusButton),
          ),
          textStyle: const TextStyle(
            fontFamily: AppTokens.fontFamily,
            fontSize: AppTokens.textSm,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppTokens.white,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: AppTokens.space3,
          vertical: 14,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusInput),
          borderSide: const BorderSide(color: AppTokens.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusInput),
          borderSide: const BorderSide(color: AppTokens.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusInput),
          borderSide: const BorderSide(color: AppTokens.infoText, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusInput),
          borderSide: const BorderSide(color: AppTokens.error),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusInput),
          borderSide: const BorderSide(color: AppTokens.error, width: 2),
        ),
        disabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusInput),
          borderSide: const BorderSide(color: AppTokens.borderSubtle),
        ),
        labelStyle: const TextStyle(
          fontFamily: AppTokens.fontFamily,
          fontSize: AppTokens.textSm,
          color: AppTokens.textMuted,
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: AppTokens.white,
        selectedColor: AppTokens.accentSoft,
        side: const BorderSide(color: AppTokens.border),
        labelStyle: const TextStyle(
          fontFamily: AppTokens.fontFamily,
          fontSize: AppTokens.textSm,
          fontWeight: FontWeight.w500,
          color: AppTokens.textPrimary,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusPill),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: AppTokens.white,
        elevation: 6,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusDialog),
        ),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: AppTokens.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(
            top: Radius.circular(AppTokens.radiusDialog),
          ),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: AppTokens.charcoal,
        contentTextStyle: const TextStyle(
          fontFamily: AppTokens.fontFamily,
          fontSize: AppTokens.textSm,
          color: AppTokens.textOnDark,
        ),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusButton),
        ),
      ),
      listTileTheme: const ListTileThemeData(
        minVerticalPadding: AppTokens.space3,
        iconColor: AppTokens.textMuted,
        textColor: AppTokens.textPrimary,
      ),
      dividerTheme: const DividerThemeData(
        color: AppTokens.borderSubtle,
        thickness: 1,
        space: 1,
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(
        color: AppTokens.accentTextLight,
      ),
      checkboxTheme: CheckboxThemeData(
        fillColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return AppTokens.charcoal;
          return AppTokens.white;
        }),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
      ),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return AppTokens.charcoal;
          return AppTokens.neutralGrey;
        }),
        trackColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return AppTokens.accent;
          return AppTokens.surfaceAlt;
        }),
      ),
    );
  }
}
