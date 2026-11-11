// Base URL: emulator reaches the backend via 10.0.2.2
const String kBaseUrl = 'http://10.0.2.2:5000/api';

// Route names
class AppRoutes {
  static const login = '/login';
  static const dashboard = '/dashboard';
  static const personalInfo = '/personal-info';
  static const healthInfo = '/health-info';
  static const goalsInfo = '/goals-info';
  static const trainerSelection = '/trainer-selection';
  static const timeSlot = '/time-slot';
  static const profileReview = '/profile-review';
  static const changeRequest = '/change-request';
  static const recommendations = '/recommendations';
  static const changePassword = '/change-password';
}
