import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { FieldGroup } from '@/components/form';
import { Description } from '@/components/ui';
import { COVER_COLOR_KEYS, type CoverColor } from '@/db/schema';
import { Spacing, useColors } from '@/theme';
import { COVER_COLORS } from '@/theme/cover-colors';

/** Cor da capa para livros sem imagem. Tocar de novo na cor marcada volta ao cinza padrão. */
export function CoverColorField({
  value,
  onChange,
}: {
  value: CoverColor | null;
  onChange: (color: CoverColor | null) => void;
}) {
  const colors = useColors();
  return (
    <FieldGroup label="Cor da capa (opcional)">
      <View accessibilityRole="radiogroup" style={styles.row}>
        {COVER_COLOR_KEYS.map((key) => {
          const selected = key === value;
          return (
            <Pressable
              key={key}
              accessibilityRole="radio"
              accessibilityLabel={COVER_COLORS[key].name}
              aria-checked={selected}
              onPress={() => onChange(selected ? null : key)}
              style={[
                styles.swatch,
                {
                  backgroundColor: COVER_COLORS[key].hex,
                  borderColor: selected ? colors.text : 'transparent',
                },
              ]}>
              {selected ? <Ionicons name="checkmark" size={20} color="#FFFFFF" /> : null}
            </Pressable>
          );
        })}
      </View>
      <Description>Aparece quando o livro não tem imagem de capa.</Description>
    </FieldGroup>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
