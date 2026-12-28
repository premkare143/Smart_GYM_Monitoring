import 'package:flutter/material.dart';
import '../services/api_service.dart';

/// Plain Material Membership & Payment history screen for members.
class MembershipScreen extends StatefulWidget {
  const MembershipScreen({super.key});

  @override
  State<MembershipScreen> createState() => _MembershipScreenState();
}

class _MembershipScreenState extends State<MembershipScreen> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic>? _data;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      _data = await ApiService.get('/memberships/my');
    } catch (e) {
      _error = e.toString();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final membership = _data?['membership'] as Map<String, dynamic>?;
    final status = (_data?['status'] ?? 'No membership yet').toString();
    final banner = _data?['banner']?.toString();
    final daysLeft = _data?['daysLeft'];
    final payments = (_data?['payments'] as List<dynamic>?) ?? [];
    final methods = (_data?['paymentMethods'] as List<dynamic>?) ?? [];
    final lastPayment = _data?['lastPayment'] as Map<String, dynamic>?;
    final plan = membership?['planId'] as Map<String, dynamic>?;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Membership & Payments'),
        actions: [IconButton(onPressed: _load, icon: const Icon(Icons.refresh))],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(_error!, style: const TextStyle(color: Colors.red)),
                      const SizedBox(height: 8),
                      ElevatedButton(onPressed: _load, child: const Text('Retry')),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      if (banner != null)
                        Card(
                          color: Colors.orange.shade100,
                          child: Padding(
                            padding: const EdgeInsets.all(12),
                            child: Text(banner, style: const TextStyle(fontWeight: FontWeight.bold)),
                          ),
                        ),
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Plan: ${plan?['name'] ?? 'None'}',
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                              Text('Status: $status'),
                              if (daysLeft != null) Text('Days left: $daysLeft'),
                              if (membership != null) ...[
                                Text('Start date: ${membership['startDate']?.toString().split('T').first ?? '-'}'),
                                Text('Next payment date: ${membership['endDate']?.toString().split('T').first ?? '-'}'),
                              ],
                              const SizedBox(height: 6),
                              if (lastPayment != null)
                                Text(
                                  'Last payment: ₹${lastPayment['amount']} on ${lastPayment['paidOn']?.toString().split('T').first ?? '-'} (${lastPayment['method']}${lastPayment['methodDetail'] != null && lastPayment['methodDetail'].toString().isNotEmpty ? ': ${lastPayment['methodDetail']}' : ''}) · Receipt ${lastPayment['receiptNo'] ?? '-'}',
                                )
                              else
                                const Text('Last payment: No payment recorded yet'),
                            ],
                          ),
                        ),
                      ),
                      if (methods.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        const Text('How to pay', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                        ...methods.map((m) {
                          final md = m as Map<String, dynamic>;
                          return ListTile(
                            dense: true,
                            title: Text((md['label'] ?? md['key'] ?? '').toString()),
                            subtitle: Text((md['instructions'] ?? '').toString()),
                          );
                        }),
                      ],
                      const SizedBox(height: 16),
                      const Text('Payment History', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                      if (payments.isEmpty)
                        const Padding(
                          padding: EdgeInsets.only(top: 6),
                          child: Text('No payment recorded yet.'),
                        )
                      else
                        ...payments.map((p) {
                          final pay = p as Map<String, dynamic>;
                          final pPlan = pay['planId'] as Map<String, dynamic>?;
                          return ListTile(
                            title: Text('${pay['receiptNo'] ?? '-'} — ₹${pay['amount']} (${pay['method']})'),
                            subtitle: Text(
                              '${pPlan?['name'] ?? ''} · Paid ${pay['paidOn']?.toString().split('T').first ?? '-'}',
                            ),
                          );
                        }),
                    ],
                  ),
                ),
    );
  }
}
