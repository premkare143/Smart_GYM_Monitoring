import 'dart:convert';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';
import 'storage_service.dart';

/// Central HTTP helper. On 401, clears token (caller decides navigation).
class ApiService {
  // ── Generic helpers ────────────────────────────────────────────────────────

  static Future<Map<String, dynamic>> get(String path) async {
    final res = await http.get(
      Uri.parse('$kBaseUrl$path'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> post(
      String path, Map<String, dynamic> body) async {
    final res = await http.post(
      Uri.parse('$kBaseUrl$path'),
      headers: await _authHeaders(),
      body: jsonEncode(body),
    );
    return _parse(res);
  }

  // ── Auth ───────────────────────────────────────────────────────────────────

  static Future<Map<String, dynamic>> login(
      String userId, String password) async {
    final res = await http.post(
      Uri.parse('$kBaseUrl/auth/login'),
      headers: _jsonHeaders(),
      body: jsonEncode({'userId': userId, 'password': password}),
    );
    return _parse(res);
  }

  // ── Member profile ─────────────────────────────────────────────────────────

  static Future<Map<String, dynamic>> getProfile() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/me'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> updateProfile(
      Map<String, dynamic> data) async {
    final res = await http.put(
      Uri.parse('$kBaseUrl/member/me'),
      headers: await _authHeaders(),
      body: jsonEncode(data),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> submitProfile(
      Map<String, dynamic> data) async {
    final res = await http.post(
      Uri.parse('$kBaseUrl/member/me/submit'),
      headers: await _authHeaders(),
      body: jsonEncode(data),
    );
    return _parse(res);
  }

  // ── Dashboard ──────────────────────────────────────────────────────────────

  static Future<Map<String, dynamic>> getDashboard() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/dashboard'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  // ── Trainers & slots ───────────────────────────────────────────────────────

  static Future<Map<String, dynamic>> getTrainers([String? shift]) async {
    final uri = (shift != null && shift.isNotEmpty && shift != 'all')
        ? Uri.parse('$kBaseUrl/member/trainers?shift=$shift')
        : Uri.parse('$kBaseUrl/member/trainers');
    final res = await http.get(
      uri,
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> getTrainerProfile(String trainerId) async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/trainers/$trainerId'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> getSlots(String trainerId) async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/trainers/$trainerId/slots'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> selectTrainer(
      String trainerId, [String? timeSlotId]) async {
    final body = {
      'trainerId': trainerId,
      if (timeSlotId != null && timeSlotId.isNotEmpty) 'timeSlotId': timeSlotId,
    };
    final res = await http.post(
      Uri.parse('$kBaseUrl/member/select-trainer'),
      headers: await _authHeaders(),
      body: jsonEncode(body),
    );
    return _parse(res);
  }

  // ── Change requests ────────────────────────────────────────────────────────

  static Future<Map<String, dynamic>> getChangeRequests() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/change-requests'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> createChangeRequest(
      String type, String reason) async {
    final res = await http.post(
      Uri.parse('$kBaseUrl/member/change-requests'),
      headers: await _authHeaders(),
      body: jsonEncode({'type': type, 'reason': reason}),
    );
    return _parse(res);
  }

  // ── Recommendations (placeholder) ─────────────────────────────────────────

  static Future<Map<String, dynamic>> getGeneralRecommendations() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/recommendations'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> getMemberApprovedWorkoutSuggestions() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/recommendations/member/my-suggestions'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> createPlanRequest({
    required String kind,
    String? note,
  }) async {
    final res = await http.post(
      Uri.parse('$kBaseUrl/workout-plans/requests'),
      headers: await _authHeaders(),
      body: jsonEncode({
        'kind': kind,
        'note': note ?? '',
      }),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> getMyPlanRequests() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/workout-plans/requests/my'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> createWorkoutPlanChangeRequest(
      String reason) async {
    return createPlanRequest(kind: 'Change current plan', note: reason);
  }

  static Future<Map<String, dynamic>> getMemberWorkoutPlanChangeRequests() async {
    return getMyPlanRequests();
  }

  static Future<Map<String, dynamic>> getWorkoutRecommendation(
      String memberId) async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/recommendations/workout/$memberId'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> getDietRecommendation(
      String memberId) async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/recommendations/diet/$memberId'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> changePassword(
      String currentPassword, String newPassword) async {
    final res = await http.put(
      Uri.parse('$kBaseUrl/member/change-password'),
      headers: await _authHeaders(),
      body: jsonEncode({
        'currentPassword': currentPassword,
        'newPassword': newPassword,
      }),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> getHealthRecord() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/health'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> updateHealthRecord(
      Map<String, dynamic> data) async {
    final res = await http.put(
      Uri.parse('$kBaseUrl/member/health'),
      headers: await _authHeaders(),
      body: jsonEncode(data),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> createHealthRequest(
      String reason, [Map<String, dynamic>? proposedValues, String? areas]) async {
    final payload = <String, dynamic>{
      'reason': reason,
    };
    if (proposedValues != null && proposedValues.isNotEmpty) {
      payload['proposedValues'] = proposedValues;
    }
    if (areas != null && areas.isNotEmpty) {
      payload['areas'] = areas;
    }
    final res = await http.post(
      Uri.parse('$kBaseUrl/member/health-requests'),
      headers: await _authHeaders(),
      body: jsonEncode(payload),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> getHealthRequests() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/health-requests'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  // ── Workout Plans & Daily Progress (B2, B5) ────────────────────────────────

  static Future<Map<String, dynamic>> getTodayWorkout() async {
    const days = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday'
    ];
    final now = DateTime.now();
    final dayName = days[now.weekday - 1]; // Dart DateTime.weekday: 1 = Monday ... 7 = Sunday
    final dateStr =
        '${now.year.toString().padLeft(4, '0')}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/today?day=$dayName&date=$dateStr'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> markTodayWorkoutDone({
    String? planId,
    String? dateString,
    String? note,
    double? weightKg,
  }) async {
    final payload = <String, dynamic>{};
    if (planId != null) payload['planId'] = planId;
    if (dateString != null) payload['dateString'] = dateString;
    if (note != null) payload['note'] = note;
    if (weightKg != null) payload['weightKg'] = weightKg;

    final res = await http.post(
      Uri.parse('$kBaseUrl/member/progress'),
      headers: await _authHeaders(),
      body: jsonEncode(payload),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> getActiveWorkoutPlan() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/plans/active'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  static Future<Map<String, dynamic>> getWorkoutPlanHistory() async {
    final res = await http.get(
      Uri.parse('$kBaseUrl/member/plans/history'),
      headers: await _authHeaders(),
    );
    return _parse(res);
  }

  // ── Internal ───────────────────────────────────────────────────────────────

  static Map<String, String> _jsonHeaders() => {
        'Content-Type': 'application/json',
      };

  static Future<Map<String, String>> _authHeaders() async {
    final token = await StorageService.getToken();
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  /// Parses response. On 401 clears the stored token.
  static Map<String, dynamic> _parse(http.Response res) {
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode == 401) {
      StorageService.deleteToken();
      throw ApiException(res.statusCode, body['message'] ?? 'Unauthorized');
    }
    if (res.statusCode >= 400) {
      throw ApiException(res.statusCode, body['message'] ?? 'Request failed');
    }
    return body;
  }
}

class ApiException implements Exception {
  final int statusCode;
  final String message;
  ApiException(this.statusCode, this.message);

  @override
  String toString() => message;
}
