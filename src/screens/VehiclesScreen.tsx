import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';
import { useSessionStore } from '../store/sessionStore';
import { colors, typography, spacing, radius } from '../theme';
import type { Vehicle } from '../types/session';

export default function VehiclesScreen() {
  const { vehicles, load, addVehicle, updateVehicle, deleteVehicle } = useSessionStore();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', mpg: '' });

  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm({ name: '', mpg: '' }); setEditingId(null); setShowForm(true); };
  const openEdit = (v: Vehicle) => { setForm({ name: v.name, mpg: v.mpg.toString() }); setEditingId(v.id); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setForm({ name: '', mpg: '' }); setEditingId(null); };

  const handleSave = () => {
    if (!form.name || !form.mpg) return;
    if (editingId) {
      updateVehicle(editingId, { name: form.name, mpg: parseFloat(form.mpg) });
    } else {
      addVehicle({ id: Date.now().toString(), name: form.name, mpg: parseFloat(form.mpg) });
    }
    closeForm();
  };

  if (showForm) {
    return (
      <View style={s.root}>
        <View style={s.formContent}>
          <View style={s.fieldCard}>
            <Text style={s.label}>Vehicle Name</Text>
            <TextInput
              style={s.input}
              value={form.name}
              onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
              placeholder="e.g. Honda Civic"
              placeholderTextColor={colors.mutedForeground}
              autoFocus
            />
          </View>
          <View style={s.fieldCard}>
            <Text style={s.label}>MPG</Text>
            <TextInput
              style={s.input}
              value={form.mpg}
              onChangeText={(v) => setForm((f) => ({ ...f, mpg: v }))}
              keyboardType="decimal-pad"
              placeholder="e.g. 28.5"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>
          <TouchableOpacity
            style={[s.saveBtn, (!form.name || !form.mpg) && { opacity: 0.5 }]}
            onPress={handleSave}
            disabled={!form.name || !form.mpg}
          >
            <Text style={s.saveBtnText}>{editingId ? 'Update Vehicle' : 'Add Vehicle'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.cancelBtn} onPress={closeForm}>
            <Text style={s.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.listContent}>
        {vehicles.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyText}>No vehicles configured</Text>
            <TouchableOpacity style={s.saveBtn} onPress={openAdd}>
              <Text style={s.saveBtnText}>Add Your First Vehicle</Text>
            </TouchableOpacity>
          </View>
        ) : (
          vehicles.map((v) => (
            <View key={v.id} style={s.vehicleRow}>
              <TouchableOpacity style={s.vehicleInfo} onPress={() => openEdit(v)}>
                <Text style={s.vehicleName}>{v.name}</Text>
                <Text style={s.vehicleMpg}>{v.mpg} MPG</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.deleteBtn} onPress={() => deleteVehicle(v.id)}>
                <Trash2 size={18} color={colors.destructive} />
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      {/* FAB — only show when there are existing vehicles */}
      {vehicles.length > 0 && (
        <TouchableOpacity style={s.fab} onPress={openAdd}>
          <Plus size={24} color={colors.primaryForeground} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  formContent: { padding: spacing.md, gap: spacing.sm },
  listContent: { padding: spacing.md, gap: spacing.sm },
  fieldCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.sm },
  label: { fontSize: typography.size.xs, color: colors.mutedForeground, marginBottom: 6 },
  input: {
    backgroundColor: colors.inputBackground, color: colors.foreground,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.sm, paddingVertical: 8, fontSize: typography.size.sm,
  },
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: radius.lg,
    paddingVertical: spacing.md, alignItems: 'center',
  },
  saveBtnText: {
    color: colors.primaryForeground, fontWeight: typography.weight.semibold,
    fontSize: typography.size.base,
  },
  cancelBtn: {
    backgroundColor: colors.surface, borderRadius: radius.lg,
    paddingVertical: spacing.sm, alignItems: 'center',
  },
  cancelBtnText: { color: colors.mutedForeground, fontSize: typography.size.sm },
  empty: { alignItems: 'center', paddingTop: 80, gap: spacing.md },
  emptyText: { color: colors.mutedForeground, fontSize: typography.size.base },
  vehicleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md,
  },
  vehicleInfo: { flex: 1, gap: 4 },
  vehicleName: { color: colors.foreground, fontSize: typography.size.base },
  vehicleMpg: { color: colors.mutedForeground, fontSize: typography.size.sm },
  deleteBtn: { backgroundColor: colors.muted, borderRadius: radius.md, padding: spacing.sm },
  fab: {
    position: 'absolute', bottom: spacing.xl, right: spacing.xl,
    backgroundColor: colors.primary, borderRadius: radius.full,
    width: 56, height: 56, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
});
