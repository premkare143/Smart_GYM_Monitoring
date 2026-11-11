import 'package:flutter/foundation.dart';
import '../services/auth_service.dart';
import '../services/storage_service.dart';

class AuthProvider extends ChangeNotifier {
  Map<String, dynamic>? _user;
  bool _loading = false;
  String? _error;

  Map<String, dynamic>? get user => _user;
  bool get loading => _loading;
  String? get error => _error;
  bool get isLoggedIn => _user != null;

  /// Returns the user map on success, throws on failure.
  Future<void> login(String userId, String password) async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      _user = await AuthService.login(userId, password);
    } catch (e) {
      _error = e.toString();
      rethrow;
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    await AuthService.logout();
    _user = null;
    notifyListeners();
  }

  /// Called on startup to restore session from stored token.
  Future<bool> tryRestoreSession() async {
    return StorageService.hasToken();
  }

  void setUser(Map<String, dynamic> user) {
    _user = user;
    notifyListeners();
  }
}
