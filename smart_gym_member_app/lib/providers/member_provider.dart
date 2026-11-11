import 'package:flutter/foundation.dart';
import '../services/api_service.dart';

class MemberProvider extends ChangeNotifier {
  Map<String, dynamic>? _profile;
  Map<String, dynamic>? _dashboard;
  final Map<String, dynamic> _draftProfile = {};
  bool _loading = false;
  String? _error;

  Map<String, dynamic>? get profile => _profile;
  Map<String, dynamic>? get dashboard => _dashboard;
  Map<String, dynamic> get draftProfile => Map<String, dynamic>.unmodifiable(_draftProfile);
  bool get loading => _loading;
  String? get error => _error;

  void updateDraft(Map<String, dynamic> partial) {
    _draftProfile.addAll(partial);
    notifyListeners();
  }

  void setDraft(Map<String, dynamic> data) {
    _draftProfile.clear();
    _draftProfile.addAll(data);
    notifyListeners();
  }

  void clearDraft() {
    _draftProfile.clear();
    notifyListeners();
  }

  void reset() {
    _profile = null;
    _dashboard = null;
    _draftProfile.clear();
    _error = null;
    _loading = false;
    notifyListeners();
  }

  Future<void> fetchProfile() async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      final data = await ApiService.getProfile();
      _profile = data['member'] as Map<String, dynamic>?;
      if (_profile != null) {
        // Populate draft profile from saved server data
        _draftProfile.addAll(_profile!);
      }
    } catch (e) {
      _error = e.toString();
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  Future<void> fetchDashboard() async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      final res = await ApiService.getDashboard();
      _dashboard = res;
      if (res['member'] != null) {
        _profile = res['member'] as Map<String, dynamic>?;
        if (_profile != null) {
          _draftProfile.addAll(_profile!);
        }
      }
    } catch (e) {
      _error = e.toString();
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  void setProfile(Map<String, dynamic> p) {
    _profile = p;
    _draftProfile.addAll(p);
    notifyListeners();
  }

  void clearDashboard() {
    _dashboard = null;
    notifyListeners();
  }
}
