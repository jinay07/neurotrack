import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { TestResult } from '../../types';

interface Props {
  results: TestResult[];
  onPressItem: (result: TestResult) => void;
  getChildName: (childId?: string) => string;
}

export function TestHistoryList({ results, onPressItem, getChildName }: Props) {
  if (!results || results.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="folder-open-outline" size={32} color="#9CA3AF" />
        <Text style={styles.emptyText}>No past results yet.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {results.map((result, idx) => {
        let status = 'Completed';
        let statusColor = Colors.primary;
        
        // Determine Threshold Met/Not Met logic based on result type
        if ('screenPositive' in result) {
          status = result.screenPositive ? 'Evaluation Recommended' : 'No Concerns Detected';
          statusColor = result.screenPositive ? '#EAB308' : '#10B981'; // Yellow for Met, Green for Not Met
        } else if ('riskLevel' in result) {
          status = result.riskLevel === 'High' ? 'Evaluation Recommended' : 'No Concerns Detected';
          statusColor = result.riskLevel === 'High' ? '#EAB308' : '#10B981';
        }

        const dateStr = result.date ? new Date(result.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Unknown Date';
        const childName = getChildName(result.childId);
        
        // Some tests (like ASD/ADHD) might have an informant field
        const informant = (result as any).informant || 'Child/Parent';

        return (
          <TouchableOpacity 
            key={idx} 
            style={styles.card} 
            activeOpacity={0.7}
            onPress={() => onPressItem(result)}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.dateText}>{dateStr}</Text>
              <View style={[styles.badge, { backgroundColor: statusColor + '15' }]}>
                <Text style={[styles.badgeText, { color: statusColor }]}>{status}</Text>
              </View>
            </View>
            
            <View style={styles.detailsRow}>
              <View style={styles.detailItem}>
                <MaterialCommunityIcons name="baby-face-outline" size={16} color="#6B7280" />
                <Text style={styles.detailText}>Child: {childName}</Text>
              </View>
              <View style={styles.detailItem}>
                <Ionicons name="people-outline" size={14} color="#6B7280" />
                <Text style={styles.detailText}>By: {informant}</Text>
              </View>
            </View>

            <View style={styles.cardFooter}>
              <Text style={styles.footerText}>Tap to view detailed results</Text>
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 12,
  },
  emptyContainer: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    borderStyle: 'dashed',
  },
  emptyText: {
    marginTop: 8,
    color: '#6B7280',
    fontSize: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 13,
    color: '#4B5563',
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  }
});
