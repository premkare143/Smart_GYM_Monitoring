import 'package:flutter/material.dart';

/// Custom vector brand mark & fitness glyph painters for the Smart Gym Member App.
/// Matches the 1.75px outline style of frontend/src/design/Icon.jsx.
class BrandMarkIcon extends StatelessWidget {
  final double size;
  final Color bgColor;
  final Color glyphColor;

  const BrandMarkIcon({
    super.key,
    this.size = 40,
    this.bgColor = const Color(0xFFA3D65C),
    this.glyphColor = const Color(0xFF171B20),
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(size * 0.26),
      ),
      child: CustomPaint(
        painter: _DumbbellMarkPainter(glyphColor),
      ),
    );
  }
}

class _DumbbellMarkPainter extends CustomPainter {
  final Color color;
  _DumbbellMarkPainter(this.color);

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final paint = Paint()
      ..color = color
      ..strokeWidth = (w * 0.085).clamp(1.6, 3.2)
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;

    final cy = h * 0.5;
    // Bar
    canvas.drawLine(Offset(w * 0.28, cy), Offset(w * 0.72, cy), paint);
    // Inner plates
    canvas.drawLine(Offset(w * 0.28, h * 0.28), Offset(w * 0.28, h * 0.72), paint);
    canvas.drawLine(Offset(w * 0.72, h * 0.28), Offset(w * 0.72, h * 0.72), paint);
    // Outer plates
    canvas.drawLine(Offset(w * 0.18, h * 0.36), Offset(w * 0.18, h * 0.64), paint);
    canvas.drawLine(Offset(w * 0.82, h * 0.36), Offset(w * 0.82, h * 0.64), paint);
  }

  @override
  bool shouldRepaint(covariant _DumbbellMarkPainter oldDelegate) =>
      oldDelegate.color != color;
}

/// Consistent outlined Material icon catalog for the Smart Gym Member App.
abstract class AppIcons {
  static const IconData workout = Icons.fitness_center_outlined;
  static const IconData diet = Icons.restaurant_outlined;
  static const IconData supplement = Icons.medication_outlined;
  static const IconData membership = Icons.credit_card_outlined;
  static const IconData health = Icons.monitor_heart_outlined;
  static const IconData profile = Icons.person_outline;
  static const IconData trainer = Icons.sports_outlined;
  static const IconData slot = Icons.schedule_outlined;
  static const IconData request = Icons.assignment_outlined;
  static const IconData history = Icons.history_outlined;
  static const IconData streak = Icons.local_fire_department_outlined;
  static const IconData done = Icons.check_circle_outline;
  static const IconData rest = Icons.bedtime_outlined;
  static const IconData lock = Icons.lock_outline;
  static const IconData unlock = Icons.lock_open_outlined;
  static const IconData notifications = Icons.notifications_outlined;
  static const IconData logout = Icons.logout_outlined;
  static const IconData refresh = Icons.refresh_outlined;
  static const IconData calendar = Icons.calendar_today_outlined;
  static const IconData chevronRight = Icons.chevron_right_outlined;
  static const IconData visibility = Icons.visibility_outlined;
  static const IconData visibilityOff = Icons.visibility_off_outlined;
  static const IconData password = Icons.key_outlined;
}
