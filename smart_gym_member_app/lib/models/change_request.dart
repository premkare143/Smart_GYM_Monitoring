class ChangeRequestModel {
  final String id;
  final String memberId;
  final String type; // 'trainer' or 'dietitian'
  final String reason;
  final String? oldAssigneeId;
  final String? oldAssigneeName;
  final String? newAssigneeId;
  final String? newAssigneeName;
  final String status; // 'pending', 'approved', 'rejected'
  final String? ownerNote;
  final DateTime? createdAt;

  ChangeRequestModel({
    required this.id,
    required this.memberId,
    required this.type,
    required this.reason,
    this.oldAssigneeId,
    this.oldAssigneeName,
    this.newAssigneeId,
    this.newAssigneeName,
    required this.status,
    this.ownerNote,
    this.createdAt,
  });

  factory ChangeRequestModel.fromJson(Map<String, dynamic> json) {
    String? oldName;
    String? oldId;
    if (json['oldAssignee'] is Map) {
      oldId = json['oldAssignee']['_id']?.toString();
      oldName = '${json['oldAssignee']['name'] ?? ''} ${json['oldAssignee']['surname'] ?? ''}'.trim();
    } else if (json['oldAssignee'] != null) {
      oldId = json['oldAssignee']?.toString();
    }

    String? newName;
    String? newId;
    if (json['newAssignee'] is Map) {
      newId = json['newAssignee']['_id']?.toString();
      newName = '${json['newAssignee']['name'] ?? ''} ${json['newAssignee']['surname'] ?? ''}'.trim();
    } else if (json['newAssignee'] != null) {
      newId = json['newAssignee']?.toString();
    }

    return ChangeRequestModel(
      id: json['_id']?.toString() ?? '',
      memberId: json['member'] is Map ? json['member']['_id']?.toString() ?? '' : json['member']?.toString() ?? '',
      type: json['type'] ?? '',
      reason: json['reason'] ?? '',
      oldAssigneeId: oldId,
      oldAssigneeName: oldName,
      newAssigneeId: newId,
      newAssigneeName: newName,
      status: json['status'] ?? 'pending',
      ownerNote: json['ownerNote'],
      createdAt: json['createdAt'] != null ? DateTime.tryParse(json['createdAt']) : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'member': memberId,
      'type': type,
      'reason': reason,
      'status': status,
      if (ownerNote != null) 'ownerNote': ownerNote,
    };
  }
}
