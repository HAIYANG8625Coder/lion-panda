import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Btn, Card, CatIcon, Field, Group, Seg, SubPage, Txt, useToast } from '@/components/ui';
import { PALETTE } from '@/db/defaults';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import type { CatKind } from '@/lib/types';
import { uid, useStore } from '@/store';

export default function CategoriesScreen() {
  const { data, saveCategory } = useStore();
  const { L, nm, lang } = useI18n();
  const c = useTheme();
  const toast = useToast();
  const [kind, setKind] = useState<CatKind>('expense');
  const [name, setName] = useState('');
  const [color, setColor] = useState(PALETTE[0]);
  const cats = data.categories.filter((x) => x.kind === kind);

  const add = () => {
    const n = name.trim();
    if (!n) return toast(L('先填名称', 'Enter a name first'));
    saveCategory({ id: uid(), kind, zh: n, en: n, color, hidden: false, sort: data.categories.length });
    setName('');
    toast(L('已添加分类', 'Category added'));
  };

  return (
    <SubPage>
      <Seg options={[['expense', L('支出', 'Expense')], ['income', L('收入', 'Income')]]} value={kind} onChange={setKind} />
      <Group>
        {cats.map((x, i) => (
          <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8, opacity: x.hidden ? 0.5 : 1, borderBottomWidth: i === cats.length - 1 ? 0 : 0.5, borderBottomColor: c.line }}>
            <CatIcon cat={x} />
            <TextInput
              defaultValue={nm(x)} style={{ flex: 1, color: c.text, fontSize: 15, paddingVertical: 6 }} returnKeyType="done"
              accessibilityLabel={L('分类名称', 'Category name')}
              onEndEditing={(e) => {
                const v = e.nativeEvent.text.trim();
                if (v && v !== nm(x)) { saveCategory({ ...x, [lang]: v }); toast(L('已改名', 'Renamed')); }
              }} />
            <Pressable hitSlop={8} onPress={() => {
              if (!x.hidden && cats.filter((y) => !y.hidden).length <= 1) return toast(L('至少保留一个分类', 'Keep at least one category'));
              saveCategory({ ...x, hidden: !x.hidden });
            }} style={{ backgroundColor: c.backgroundSelected, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
              <Txt type="small" color="textSecondary">{x.hidden ? L('显示', 'Show') : L('隐藏', 'Hide')}</Txt>
            </Pressable>
          </View>
        ))}
      </Group>
      <Txt type="caption" color="textSecondary">{L('直接在框里改名。隐藏的分类不会出现在记账页，旧记录保留。', 'Rename right in the box. Hidden categories leave the add screen; old records keep them.')}</Txt>
      <Card>
        <Txt type="heading">{L('添加分类', 'Add a category')}</Txt>
        <Field label={L('名称', 'Name')} value={name} onChangeText={setName} placeholder={L('例如：宠物', 'e.g. Pets')} />
        <Txt type="caption" color="textSecondary">{L('颜色', 'Colour')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {PALETTE.map((p) => (
            <Pressable key={p} onPress={() => setColor(p)} accessibilityLabel={p} accessibilityState={{ selected: color === p }}
              style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: p, borderWidth: color === p ? 3 : 0, borderColor: c.text }} />
          ))}
        </View>
        <Btn label={L('添加', 'Add')} onPress={add} />
      </Card>
    </SubPage>
  );
}
