import { useState } from 'react';
import { View } from 'react-native';

import { FormModal } from '../components/FormModal';
import { useAction, useSubmit } from '../components/hooks';
import { SelectField } from '../components/SelectField';
import { Field, ToggleField } from '../components/ui';
import { useSQLiteContext } from '../db/remoteDb';
import type { Category, Medicine } from '../db/repository';
import { useI18n } from '../i18n';
import { createCategory, createMedicine, DOSAGE_FORMS, updateMedicine, type MedicineInput } from '../services/catalog';
import { can } from '../services/permissions';
import { getSettings } from '../services/settings';
import { useUser } from '../session';

type Form = Omit<MedicineInput, 'selling_price' | 'min_stock_level'> & { selling_price: string; min_stock_level: string };

const emptyForm = (minStock: number): Form => ({
  category_id: null,
  brand_name: '',
  generic_name: '',
  strength: '',
  dosage_form: 'TABLET',
  unit: '',
  barcode: '',
  selling_price: '',
  min_stock_level: String(minStock),
  requires_prescription: false,
});

/** The add/edit medicine form, shared by Medicines and Inventory. Render `medicineForm` in the screen. */
export function useMedicineForm(categories: Category[] | undefined, onCreated?: (medicineId: number) => void) {
  const { t } = useI18n();
  const db = useSQLiteContext();
  const user = useUser();
  const [editing, setEditing] = useState<Medicine | 'new' | null>(null);
  const [form, setForm] = useState<Form>(emptyForm(10));
  const { errors, error, saving, submit, reset } = useSubmit();
  const run = useAction();

  const openNew = async (brandName = '') => {
    const settings = await getSettings(db);
    reset();
    setForm({ ...emptyForm(settings.default_min_stock), brand_name: brandName });
    setEditing('new');
  };

  const openEdit = (m: Medicine) => {
    reset();
    setForm({
      category_id: m.category_id,
      brand_name: m.brand_name,
      generic_name: m.generic_name,
      strength: m.strength ?? '',
      dosage_form: m.dosage_form,
      unit: m.unit,
      barcode: m.barcode ?? '',
      selling_price: String(m.selling_price),
      min_stock_level: String(m.min_stock_level),
      requires_prescription: !!m.requires_prescription,
    });
    setEditing(m);
  };

  const addCategory = (category_name: string) =>
    run(async () => {
      const id = await createCategory(db, user, { category_name });
      setForm((f) => ({ ...f, category_id: id }));
    });

  const save = async () => {
    const saved = await submit<unknown>(() => (editing === 'new' ? createMedicine(db, user, form) : updateMedicine(db, user, (editing as Medicine).medicine_id, form)));
    if (saved === undefined) return;
    setEditing(null);
    if (editing === 'new') onCreated?.(saved as number);
  };

  const set = <K extends keyof Form>(key: K) => (value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const medicineForm = (
    <FormModal
      visible={editing !== null}
      title={editing === 'new' ? t('medicines.add') : t('medicines.edit')}
      onClose={() => setEditing(null)}
      onSubmit={save}
      submitting={saving}
      error={error}
    >
      <Field label={t('field.brandName')} value={form.brand_name} onChangeText={set('brand_name')} error={errors.brand_name} placeholder={t('medicines.brandPlaceholder')} />
      <Field label={t('medicines.genericLabel')} value={form.generic_name} onChangeText={set('generic_name')} error={errors.generic_name} placeholder={t('medicines.genericPlaceholder')} />
      <SelectField
        label={t('field.category')}
        value={form.category_id}
        onChange={set('category_id')}
        error={errors.category_id}
        onCreate={can(user, 'categories.write') ? addCategory : undefined}
        options={(categories ?? []).map((c) => ({ value: c.category_id, label: c.category_name }))}
      />
      <View style={pair}>
        <View style={{ flex: 1 }}>
          <Field label={t('field.strength')} value={form.strength ?? ''} onChangeText={set('strength')} error={errors.strength} placeholder={t('medicines.strengthPlaceholder')} />
        </View>
        <View style={{ flex: 1 }}>
          <SelectField
            label={t('field.dosageForm')}
            value={form.dosage_form}
            onChange={set('dosage_form')}
            error={errors.dosage_form}
            options={DOSAGE_FORMS.map((f) => ({ value: f, label: t(`dosage.${f}`) }))}
          />
        </View>
      </View>
      <Field label={t('field.unitSold')} value={form.unit} onChangeText={set('unit')} error={errors.unit} placeholder={t('medicines.unitPlaceholder')} />
      <View style={pair}>
        <View style={{ flex: 1 }}>
          <Field label={t('field.sellingPriceMnt')} value={form.selling_price} onChangeText={set('selling_price')} error={errors.selling_price} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label={t('field.minStockLevel')} value={form.min_stock_level} onChangeText={set('min_stock_level')} error={errors.min_stock_level} keyboardType="number-pad" />
        </View>
      </View>
      <Field label={t('field.barcodeOptional')} value={form.barcode ?? ''} onChangeText={set('barcode')} error={errors.barcode} keyboardType="number-pad" />
      <ToggleField label={t('medicines.rxOnly')} value={form.requires_prescription} onChange={set('requires_prescription')} hint={t('medicines.rxHint')} />
    </FormModal>
  );

  return { openNew, openEdit, medicineForm };
}

const pair = { flexDirection: 'row', gap: 10 } as const;
