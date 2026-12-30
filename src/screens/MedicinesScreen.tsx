import { useSQLiteContext } from '../db/remoteDb';
import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';

import { Text } from '../components/Text';
import { FormGlyph } from '../components/brand';
import { confirmAction, useToast } from '../components/feedback';
import { useAction } from '../components/hooks';
import { SelectField } from '../components/SelectField';
import { Sheet } from '../components/Sheet';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorBanner,
  Icon,
  LoadingState,
  KeyValue,
  ListGroup,
  ListItem,
  ScreenHeader,
  SearchBar,
  SectionTitle,
  StockMeter,
  screen,
} from '../components/ui';
import { useDbQuery } from '../db/DataContext';
import { EMONOS_CATALOG_DATE, emonosProductUrl } from '../db/emonosCatalog';
import { listBatches, listCategories, listMedicines, type Medicine, type MedicineFilter } from '../db/repository';
import { daysLabel, formatNumber, medicineLabel, money, shortDate } from '../format';
import { useI18n, type TranslationKey } from '../i18n';
import { importEmonosMedicines, setMedicineActive, type DosageForm } from '../services/catalog';
import { can } from '../services/permissions';
import { friendlyError } from '../db/errors';
import { useUser } from '../session';
import { makeStyles, useTheme } from '../theme';
import { useMedicineForm } from './useMedicineForm';
import { useIntent, type Intent, type Navigate } from './navigation';

const FILTERS: [MedicineFilter, TranslationKey][] = [
  ['all', 'medicines.filter.all'],
  ['low', 'medicines.filter.low'],
  ['out', 'medicines.filter.out'],
  ['rx', 'medicines.filter.rx'],
  ['inactive', 'medicines.filter.inactive'],
];

export function MedicinesScreen({ intent, onNavigate }: { intent?: Intent | null; onNavigate: Navigate }) {
  const { t, tn } = useI18n();
  const { colors } = useTheme();
  const styles = useStyles();
  const db = useSQLiteContext();
  const user = useUser();
  const canEdit = can(user, 'medicines.write');
  const canImport = canEdit && can(user, 'categories.write');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<MedicineFilter>('all');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [tableLayout, setTableLayout] = useState(false);
  // From Today's "Low or out of stock": open the catalogue on that filter.
  useIntent(intent, (value) => {
    if (value === 'low') {
      setFilter('low');
      setCategoryId(null);
      setSearch('');
    }
  });
  const { data: medicines, error } = useDbQuery((db) => listMedicines(db, { search, filter, categoryId }), [search, filter, categoryId]);
  const { data: categories, error: categoryError } = useDbQuery((db) => listCategories(db));
  const noCategories = canEdit && categories?.length === 0;
  const filtered = !!search.trim() || filter !== 'all' || categoryId !== null;
  const emptyHint = filtered ? 'medicines.emptyHint' : noCategories ? 'medicines.categoryRequired' : canEdit ? 'medicines.addFirst' : undefined;

  const [detail, setDetail] = useState<Medicine | null>(null);
  const [importing, setImporting] = useState(false);
  const { openNew, openEdit, medicineForm } = useMedicineForm(categories);
  const run = useAction();
  const toast = useToast();

  const importCatalog = async () => {
    const label = t('medicines.importEmonos');
    const message = t('medicines.emonosConfirm', { date: shortDate(EMONOS_CATALOG_DATE) });
    if (!(await confirmAction(label, message, label))) return;
    setImporting(true);
    try {
      await run(async () => {
        const added = await importEmonosMedicines(db, user);
        if (added > 0) {
          setSearch('');
          setFilter('all');
          setCategoryId(null);
        }
        toast(added > 0 ? t('medicines.emonosAdded', { count: added }) : t('medicines.emonosNone'));
      });
    } finally {
      setImporting(false);
    }
  };

  const toggleActive = async (m: Medicine) => {
    if (m.is_active && !(await confirmAction(t('medicines.deactivateTitle'), t('medicines.deactivateBody', { name: medicineLabel(m) }), t('medicines.deactivate')))) return;
    if (await run(() => setMedicineActive(db, user, m.medicine_id, !m.is_active), m.is_active ? t('medicines.deactivated') : t('medicines.reactivated'))) setDetail(null);
  };

  return (
    <ScrollView contentContainerStyle={screen.content} keyboardShouldPersistTaps="handled">
      <ScreenHeader
        title={t('medicines.title')}
        subtitle={medicines ? tn('count.shown', medicines.length) : undefined}
        action={
          noCategories ? (
            can(user, 'categories.write') ? (
              <Button title={t('more.categories')} icon="pricetags-outline" onPress={() => onNavigate('more', 'categories')} />
            ) : undefined
          ) : canEdit ? <Button title={t('medicines.add')} icon="add" onPress={() => openNew()} disabled={!categories} /> : undefined
        }
      />
      <View onLayout={({ nativeEvent }) => setTableLayout(nativeEvent.layout.width >= 680)}>
        <ListGroup>
          <View style={styles.toolbar}>
            <View style={[styles.filterFields, tableLayout && styles.filterFieldsWide]}>
              <View style={tableLayout && styles.searchField}>
                <SearchBar value={search} onChangeText={setSearch} placeholder={t('medicines.search')} />
              </View>
              {categories?.length ? (
                <View style={tableLayout && styles.categoryFilter}>
                  <SelectField
                    label={t('field.category')}
                    value={categoryId}
                    onChange={setCategoryId}
                    options={[
                      { value: null, label: t('medicines.allCategories') },
                      ...categories.map((c) => ({ value: c.category_id, label: c.category_name })),
                    ]}
                  />
                </View>
              ) : null}
            </View>
            <View style={styles.chips}>
              {FILTERS.map(([key, label]) => (
                <Chip key={key} label={t(label)} active={filter === key} onPress={() => setFilter(key)} />
              ))}
            </View>
            {canImport ? (
              <Button
                title={t('medicines.importEmonos')}
                variant="secondary"
                icon="download-outline"
                small
                style={styles.importButton}
                loading={importing}
                disabled={!medicines || !categories}
                onPress={importCatalog}
              />
            ) : null}
          </View>
          {error || categoryError ? <View style={styles.status}><ErrorBanner message={error ?? categoryError ?? ''} /></View> : null}
          {!medicines && !error ? <View style={styles.status}><LoadingState /></View> : null}
          {medicines?.length === 0 ? (
            <EmptyState
              icon={filtered ? 'search-outline' : 'medkit-outline'}
              text={t(filtered ? 'medicines.empty' : 'medicines.noActive')}
              hint={emptyHint ? t(emptyHint) : undefined}
            />
          ) : null}
          {tableLayout && !!medicines?.length ? (
            <View style={[styles.row, styles.tableHeading]}>
              <Text style={[styles.columnHeading, styles.medicineCell]}>{t('field.medicine')}</Text>
              <Text style={[styles.columnHeading, styles.categoryCell]}>{t('field.category')}</Text>
              <Text style={[styles.columnHeading, styles.stockCell]}>{t('medicine.sellableStock')}</Text>
              <Text style={[styles.columnHeading, styles.priceCell, styles.alignRight]}>{t('field.sellingPrice')}</Text>
              <View style={styles.chevronCell} />
            </View>
          ) : null}
          {medicines?.map((m, i) => (
            <ListItem index={i} key={m.medicine_id} onPress={() => setDetail(m)} style={styles.listItem}>
              <View style={styles.row}>
                <View style={[styles.row, styles.medicineCell]}>
                  <FormGlyph form={m.dosage_form} size={tableLayout ? 40 : 34} rx={!!m.requires_prescription} />
                  <View style={styles.medicineCell}>
                    <View style={styles.top}>
                      <Text style={styles.name} numberOfLines={tableLayout ? 1 : 2}>
                        {medicineLabel(m)}
                      </Text>
                      {m.requires_prescription ? <Badge label={t('medicine.rx')} tone="rx" /> : null}
                    </View>
                    <Text style={styles.muted} numberOfLines={1}>
                      {m.generic_name} · {t(`dosage.${m.dosage_form as DosageForm}`)} · {m.unit}
                    </Text>
                  </View>
                </View>
                {tableLayout ? <Text numberOfLines={1} style={[styles.muted, styles.categoryCell]}>{m.category_name}</Text> : null}
                <View style={tableLayout ? [styles.row, styles.tableNumbers] : styles.right}>
                  {!tableLayout ? <Text style={styles.price}>{money(m.selling_price)}</Text> : null}
                  <View style={[styles.stock, tableLayout ? styles.stockCell : styles.right]}>
                    {m.is_active ? (
                      <>
                        <Text style={[styles.stockText, m.stock_state !== 'OK' && { color: m.stock_state === 'OUT' ? colors.danger : colors.warning, fontWeight: '600' }]}>
                          {m.stock_state === 'OUT' ? t('stock.OUT') : t('stock.inStock', { count: m.sellable_stock })}
                        </Text>
                        <StockMeter stock={m.sellable_stock} min={m.min_stock_level} state={m.stock_state} />
                      </>
                    ) : <Badge label={t('common.inactive')} />}
                  </View>
                  {tableLayout ? <Text style={[styles.price, styles.priceCell, styles.alignRight]}>{money(m.selling_price)}</Text> : null}
                </View>
                <View style={styles.chevronCell}><Icon name="chevron-forward" size={16} /></View>
              </View>
            </ListItem>
          ))}
        </ListGroup>
      </View>

      <MedicineDetail
        medicine={detail}
        onClose={() => setDetail(null)}
        onEdit={canEdit ? (m) => { setDetail(null); openEdit(m); } : undefined}
        onToggleActive={canEdit ? toggleActive : undefined}
      />

      {medicineForm}
    </ScrollView>
  );
}

function MedicineDetail({
  medicine,
  onClose,
  onEdit,
  onToggleActive,
}: {
  medicine: Medicine | null;
  onClose: () => void;
  onEdit?: (m: Medicine) => void;
  onToggleActive?: (m: Medicine) => void;
}) {
  const { t } = useI18n();
  const styles = useStyles();
  const toast = useToast();
  const { data: batches } = useDbQuery((db) => (medicine ? listBatches(db, { medicineId: medicine.medicine_id }) : Promise.resolve([])), [medicine?.medicine_id]);
  // Keep the last medicine while the sheet animates closed.
  const [last, setLast] = useState(medicine);
  if (medicine && medicine !== last) setLast(medicine);
  const m = medicine ?? last;
  if (!m) return null;
  const sourceUrl = emonosProductUrl(m);
  return (
    <Sheet
      visible={!!medicine}
      title={medicineLabel(m)}
      subtitle={m.is_active ? undefined : t('common.inactive')}
      onClose={onClose}
      footer={
        onEdit || onToggleActive ? (
          <>
            {onToggleActive ? (
              <Button title={m.is_active ? t('medicines.deactivate') : t('medicines.reactivate')} variant={m.is_active ? 'danger' : 'secondary'} onPress={() => onToggleActive(m)} />
            ) : null}
            <View style={{ flex: 1 }} />
            {onEdit ? <Button title={t('common.edit')} icon="create-outline" onPress={() => onEdit(m)} /> : null}
          </>
        ) : undefined
      }
    >
      <Card>
        <KeyValue label={t('field.genericName')} value={m.generic_name} />
        <KeyValue label={t('medicine.formUnit')} value={`${t(`dosage.${m.dosage_form as DosageForm}`)} · ${m.unit}`} />
        <KeyValue label={t('field.category')} value={m.category_name} />
        <KeyValue label={t('field.barcode')} value={m.barcode ?? '—'} />
        <KeyValue label={t('field.sellingPrice')} value={money(m.selling_price)} strong />
        <KeyValue label={t('medicine.prescription')} value={m.requires_prescription ? t('medicine.rxRequired') : t('medicine.rxNotRequired')} />
        <KeyValue label={t('medicine.sellableStock')} value={`${formatNumber(m.sellable_stock)} (${t('medicine.minShort', { min: m.min_stock_level })})`} />
        <KeyValue label={t('medicine.onShelf')} value={formatNumber(m.stock_on_hand)} />
        <KeyValue label={t('medicine.nextExpiry')} value={m.next_expiry ? shortDate(m.next_expiry) : '—'} />
        {sourceUrl ? (
          <View style={styles.catalogSource}>
            <Text style={styles.muted}>{t('medicine.catalogDate', { date: shortDate(EMONOS_CATALOG_DATE) })}</Text>
            <Button
              title={t('medicine.catalogSource')}
              icon="open-outline"
              variant="ghost"
              small
              onPress={() => { Linking.openURL(sourceUrl).catch((error) => toast(friendlyError(error), 'error')); }}
            />
          </View>
        ) : null}
      </Card>
      <SectionTitle>{t('medicine.batches')}</SectionTitle>
      {batches?.length === 0 ? <EmptyState icon="cube-outline" text={t('medicine.noBatches')} hint={t('medicine.noBatchesHint')} /> : null}
      {batches?.map((b) => (
        <Card key={b.batch_id} style={{ marginBottom: 6, paddingVertical: 10 }}>
          <View style={styles.top}>
            <Text style={styles.name}>{b.batch_number}</Text>
            <View style={{ flex: 1 }} />
            <Text style={styles.muted}>
              {b.quantity_remaining}/{b.quantity_received}
            </Text>
          </View>
          <Text style={styles.muted}>
            {t('batch.expiresLine', { date: shortDate(b.expiry_date), days: daysLabel(b.days_to_expiry), supplier: b.supplier_name ?? t('common.noSupplier'), state: t(`batch.${b.batch_state}`) })}
          </Text>
        </Card>
      ))}
    </Sheet>
  );
}

const useStyles = makeStyles((colors) => ({
  catalogSource: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, alignItems: 'flex-start', gap: 4 },
  toolbar: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  filterFields: { gap: 0 },
  filterFieldsWide: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  searchField: { flex: 1, minWidth: 0 },
  categoryFilter: { width: '34%', maxWidth: 240 },
  chips: { gap: 8, flexDirection: 'row', flexWrap: 'wrap' },
  importButton: { alignSelf: 'flex-start', marginTop: 12 },
  status: { padding: 16 },
  tableHeading: { backgroundColor: colors.surfaceAlt, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 11, paddingHorizontal: 16 },
  columnHeading: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  listItem: { paddingVertical: 16, paddingHorizontal: 20 },
  medicineCell: { flex: 1, minWidth: 0 },
  categoryCell: { flex: 0.5, minWidth: 90 },
  stockCell: { width: 124 },
  priceCell: { width: 96 },
  chevronCell: { width: 16, flexShrink: 0 },
  alignRight: { textAlign: 'right' },
  tableNumbers: { flexShrink: 0 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text, flexShrink: 1 },
  price: { fontSize: 14, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  muted: { fontSize: 13, color: colors.muted, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  right: { alignItems: 'flex-end', gap: 4, flexShrink: 0 },
  stock: { gap: 4 },
  stockText: { fontSize: 12, color: colors.muted },
}));
