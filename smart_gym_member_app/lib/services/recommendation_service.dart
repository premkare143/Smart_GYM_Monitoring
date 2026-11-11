import 'api_service.dart';

class RecommendationService {
  Future<Map<String, dynamic>> getRecommendationsStatus() async {
    try {
      return await ApiService.getGeneralRecommendations();
    } catch (_) {
      return {
        'available': false,
        'message': 'ML recommendation engine will be integrated in next semester.',
      };
    }
  }

  Future<Map<String, dynamic>> getWorkoutRecommendation(String memberId) async {
    try {
      return await ApiService.getWorkoutRecommendation(memberId);
    } catch (_) {
      return {
        'available': false,
        'message': 'Personalized workout recommendation model under development.',
      };
    }
  }

  Future<Map<String, dynamic>> getDietRecommendation(String memberId) async {
    try {
      return await ApiService.getDietRecommendation(memberId);
    } catch (_) {
      return {
        'available': false,
        'message': 'Personalized dietary recommendation model under development.',
      };
    }
  }
}
