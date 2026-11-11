import 'package:flutter/material.dart';
import '../models/change_request.dart';
import '../services/api_service.dart';

/// Submit a trainer or dietitian change request.
class ChangeRequestScreen extends StatefulWidget {
  const ChangeRequestScreen({super.key});

  @override
  State<ChangeRequestScreen> createState() => _ChangeRequestScreenState();
}

class _ChangeRequestScreenState extends State<ChangeRequestScreen> {
  bool _loading = false;
  bool _listLoading = true;
  List<ChangeRequestModel> _requests = [];

  String? _type; // 'trainer' or 'dietitian'
  final _reasonCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadRequests();
  }

  @override
  void dispose() {
    _reasonCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadRequests() async {
    setState(() => _listLoading = true);
    try {
      final data = await ApiService.getChangeRequests();
      final list = (data['requests'] as List<dynamic>? ?? []);
      _requests = list.map((r) => ChangeRequestModel.fromJson(r as Map<String, dynamic>)).toList();
    } catch (e) {
      // ignore list errors silently, still show the form
    } finally {
      if (mounted) setState(() => _listLoading = false);
    }
  }

  Future<void> _submit() async {
    if (_type == null) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Select type (trainer or dietitian)')));
      return;
    }
    if (_reasonCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Enter a reason')));
      return;
    }
    setState(() => _loading = true);
    try {
      await ApiService.createChangeRequest(_type!, _reasonCtrl.text.trim());
      _reasonCtrl.clear();
      _type = null;
      await _loadRequests();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Change request submitted')));
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Request Change')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('Submit a Change Request',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: _type,
              decoration: const InputDecoration(labelText: 'Request Type *'),
              items: const [
                DropdownMenuItem(value: 'trainer', child: Text('Trainer')),
                DropdownMenuItem(
                    value: 'dietitian', child: Text('Dietitian')),
              ],
              onChanged: (v) => setState(() => _type = v),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _reasonCtrl,
              decoration: const InputDecoration(labelText: 'Reason *'),
              maxLines: 3,
            ),
            const SizedBox(height: 16),
            _loading
                ? const Center(child: CircularProgressIndicator())
                : ElevatedButton(
                    onPressed: _submit,
                    child: const Text('Submit'),
                  ),
            const Divider(height: 32),
            const Text('Previous Requests',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 8),
            if (_listLoading)
              const Center(child: CircularProgressIndicator())
            else if (_requests.isEmpty)
              const Text('No change requests yet.')
            else
              ..._requests.map((req) {
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    title: Text('${req.type.toUpperCase()} Change Request'),
                    subtitle: Text(
                        'Reason: ${req.reason}\nStatus: ${req.status}${req.ownerNote != null ? '\nOwner Note: ${req.ownerNote}' : ''}'),
                    isThreeLine: true,
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}
