import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:smart_gym_member_app/providers/auth_provider.dart';
import 'package:smart_gym_member_app/providers/member_provider.dart';
import 'package:smart_gym_member_app/screens/dashboard_screen.dart';

class TestMemberProvider extends MemberProvider {
  Map<String, dynamic>? _customDashboard;

  void setCustomDashboard(Map<String, dynamic> d) {
    _customDashboard = d;
    notifyListeners();
  }

  @override
  Map<String, dynamic>? get dashboard => _customDashboard ?? super.dashboard;
}

void main() {
  testWidgets('Test DashboardScreen with Monday workout', (tester) async {
    final auth = AuthProvider();
    final mp = TestMemberProvider();

    final arjunData = {
      "member": {
        "isTemporaryPassword": false,
        "_id": "6af022811b4f81ea72de13fe",
        "userId": "9876543230",
        "role": "member",
        "name": "Arjun",
        "surname": "Verma",
        "email": "arjun.verma@example.com",
        "mobile": "9876543230",
        "gender": "male",
        "dob": "1999-04-12T00:00:00.000Z",
        "isActive": true,
        "profileLocked": false,
        "resetAttempts": 0,
        "assignedTrainer": {
          "_id": "6af022801b4f81ea72de13e2",
          "name": "Vikram",
          "surname": "Rathore",
          "qualification": "ACE Certified Personal Trainer (CPT)",
          "specialization": "Strength & Conditioning",
          "experience": 6,
          "experienceDetails": "6+ years training elite athletes in powerlifting, hypertrophy, and functional strength conditioning.",
          "availability": "06:00 AM - 12:00 PM",
          "shift": "morning"
        },
        "assignedDietitian": null,
        "assignedTimeSlot": null,
        "assignmentStatus": "active",
        "profileSubmitted": true,
        "height": 176,
        "weight": 74,
        "bodyFat": 18,
        "fitnessLevel": "beginner",
        "fitnessGoal": "weight_loss",
        "workoutExperience": "1_to_3_years",
        "dietPreference": "vegetarian",
        "medicalConditions": "None (Medically Fit)",
        "allergies": "None",
        "injuries": "Shoulder Impingement",
        "status": "active",
        "documents": [],
        "createdAt": "2026-11-08T07:19:29.115Z",
        "updatedAt": "2026-11-08T09:23:14.167Z",
        "address": ""
      },
      "workoutPlan": {
        "_id": "6af4202e18e4e3314750a2c0",
        "member": "6af022811b4f81ea72de13fe",
        "trainer": {
          "_id": "6af022801b4f81ea72de13e2",
          "name": "Vikram",
          "surname": "Rathore",
          "specialization": "Strength & Conditioning"
        },
        "version": 80,
        "status": "Approved",
        "isActive": true,
        "splitType": "Upper / Lower Split",
        "weeklyPlan": []
      },
      "dietPlan": null
    };

    mp.setCustomDashboard(arjunData);

    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider<AuthProvider>.value(value: auth),
          ChangeNotifierProvider<MemberProvider>.value(value: mp),
        ],
        child: const MaterialApp(
          home: DashboardScreen(),
        ),
      ),
    );

    await tester.pump();
    expect(find.byType(DashboardScreen), findsOneWidget);
  });
}
