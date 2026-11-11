import 'package:flutter_test/flutter_test.dart';
import 'package:smart_gym_member_app/utils/validators.dart';

void main() {
  group('Validators Test Suite', () {
    test('required validator correctly validates non-empty strings', () {
      expect(Validators.required(null), isNotNull);
      expect(Validators.required(''), isNotNull);
      expect(Validators.required('  '), isNotNull);
      expect(Validators.required('John'), isNull);
    });

    test('mobile validator requires exactly 10 digits', () {
      expect(Validators.mobile(null), isNotNull);
      expect(Validators.mobile('12345'), isNotNull);
      expect(Validators.mobile('9876543210'), isNull);
      expect(Validators.mobile('9876543210a'), isNotNull);
    });

    test('email validator verifies valid and optional email patterns', () {
      expect(Validators.email(null), isNull); // optional
      expect(Validators.email(''), isNull);
      expect(Validators.email('invalid-email'), isNotNull);
      expect(Validators.email('member@gym.com'), isNull);
    });

    test('positiveNumber validates numeric input strictly', () {
      expect(Validators.positiveNumber('0'), isNotNull);
      expect(Validators.positiveNumber('-5'), isNotNull);
      expect(Validators.positiveNumber('abc'), isNotNull);
      expect(Validators.positiveNumber('72.5'), isNull);
    });
  });
}
