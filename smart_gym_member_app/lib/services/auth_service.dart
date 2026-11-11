import 'storage_service.dart';
import 'api_service.dart';

class AuthService {
  /// Login: stores token, returns user map.
  static Future<Map<String, dynamic>> login(
      String userId, String password) async {
    final data = await ApiService.login(userId, password);
    final token = data['token'] as String;
    await StorageService.saveToken(token);
    return data['user'] as Map<String, dynamic>;
  }

  static Future<void> logout() => StorageService.clearAll();

  static Future<bool> isLoggedIn() => StorageService.hasToken();
}
