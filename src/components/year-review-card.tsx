import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, Text as RNText, View, type TextProps } from 'react-native';

import type { YearReview } from '@/db/year-review';
import { formatBooks, formatMinutes, formatNumber, formatPages } from '@/lib/format';
import { goalTitle } from '@/lib/goal-period';
import { Colors, Fonts } from '@/theme';

/** Altura sobre largura: 9:16, o formato dos stories (1080 × 1920). */
export const REVIEW_ASPECT = 16 / 9;

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

/** Sempre com as cores claras do Lido: a imagem sai igual no tema claro ou escuro. */
const C = {
  background: Colors.light.primary,
  text: Colors.light.onPrimary,
  soft: 'rgba(255,255,255,0.72)',
  line: 'rgba(255,255,255,0.18)',
  accent: Colors.light.accent,
  coverBack: 'rgba(255,255,255,0.14)',
};

const MAX_VISIBLE_COVERS = 6;

/** A altura da imagem é fixa, então o texto não segue o tamanho de letra do celular. */
function Text(props: TextProps) {
  return <RNText allowFontScaling={false} {...props} />;
}

/** Uma meta aparece com o progresso dela; várias, com quantas foram alcançadas. */
function goalHighlight(goals: YearReview['goals']) {
  if (goals.length === 0) return null;
  const icon = 'flag-outline' as const;
  if (goals.length === 1) {
    const [goal] = goals;
    return {
      icon,
      label: goalTitle(goal),
      value: `${formatNumber(goal.booksRead)} de ${formatBooks(goal.booksTarget)}`,
    };
  }
  const reached = goals.filter((goal) => goal.booksRead >= goal.booksTarget).length;
  return {
    icon,
    label: 'Metas alcançadas',
    value: `${formatNumber(reached)} de ${formatNumber(goals.length)}`,
  };
}

/**
 * O resumo do ano desenhado como uma imagem para compartilhar. Os tamanhos
 * crescem com `width`, para a imagem ter a mesma cara em qualquer celular.
 * `collapsable={false}` é o que permite ao Android capturar esta View.
 */
export function YearReviewCard({
  review,
  width,
  ref,
}: {
  review: YearReview;
  width: number;
  ref?: Ref<ComponentRef<typeof View>>;
}) {
  const u = width / 320;
  const size = (n: number) => Math.round(n * u);
  const covers = review.covers.slice(0, MAX_VISIBLE_COVERS);
  const coverWidth = size(36);

  const highlights = [
    review.bestMonth && {
      icon: 'calendar-outline' as const,
      label: 'Melhor mês',
      value: `${MONTH_NAMES[review.bestMonth.month]} · ${
        review.bestMonth.metric === 'pages'
          ? formatPages(review.bestMonth.value)
          : formatMinutes(review.bestMonth.value)
      }`,
    },
    review.longestStreak > 1 && {
      icon: 'flame-outline' as const,
      label: 'Maior sequência',
      value: `${formatNumber(review.longestStreak)} dias seguidos`,
    },
    review.topGenre && {
      icon: 'pricetag-outline' as const,
      label: 'Gênero mais lido',
      value: review.topGenre,
    },
    review.topAuthor && {
      icon: 'person-outline' as const,
      label: 'Autor mais lido',
      value: review.topAuthor,
    },
    goalHighlight(review.goals),
  ].filter((item) => !!item);

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[
        styles.card,
        { width, height: width * REVIEW_ASPECT, padding: size(22), gap: size(14) },
      ]}>
      <View style={styles.top}>
        <Text style={[styles.brand, { fontSize: size(20) }]}>Lido</Text>
        <Text style={[styles.year, { fontSize: size(20) }]}>{review.year}</Text>
      </View>

      <View>
        <Text style={[styles.soft, { fontSize: size(13), fontFamily: Fonts.medium }]}>
          Meu ano de leitura
        </Text>
        <View style={[styles.row, { gap: size(8), alignItems: 'baseline' }]}>
          <Text style={[styles.big, { fontSize: size(64), lineHeight: size(70) }]}>
            {formatNumber(review.booksRead)}
          </Text>
          <Text style={[styles.text, { fontSize: size(20), fontFamily: Fonts.semibold }]}>
            {review.booksRead === 1 ? 'livro lido' : 'livros lidos'}
          </Text>
        </View>
      </View>

      <View style={[styles.row, styles.stats, { paddingVertical: size(10) }]}>
        {[
          { value: review.pagesRead, label: 'páginas' },
          { value: review.hoursRead, label: 'horas' },
          { value: review.daysRead, label: 'dias lendo' },
        ].map((stat) => (
          <View key={stat.label} style={styles.stat}>
            <Text style={[styles.text, { fontSize: size(20), fontFamily: Fonts.bold }]}>
              {formatNumber(stat.value)}
            </Text>
            <Text style={[styles.soft, { fontSize: size(11), fontFamily: Fonts.regular }]}>
              {stat.label}
            </Text>
          </View>
        ))}
      </View>

      {covers.length > 0 ? (
        <View style={[styles.row, { gap: size(6) }]}>
          {covers.map((url) => (
            <View
              key={url}
              style={[
                styles.cover,
                { width: coverWidth, height: coverWidth * 1.5, borderRadius: size(3) },
              ]}>
              <Image source={url} contentFit="cover" style={StyleSheet.absoluteFill} />
            </View>
          ))}
          {review.booksRead > covers.length ? (
            <Text style={[styles.soft, { fontSize: size(12), alignSelf: 'center' }]}>
              {`+${formatNumber(review.booksRead - covers.length)}`}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: size(8) }}>
        {highlights.map((item) => (
          <View key={item.label} style={[styles.row, { gap: size(8), alignItems: 'center' }]}>
            <Ionicons name={item.icon} size={size(16)} color={C.accent} />
            {/* O título de uma meta pode ser comprido: deixa espaço para o valor. */}
            <Text
              numberOfLines={1}
              style={[
                styles.soft,
                { maxWidth: '60%', fontSize: size(12), fontFamily: Fonts.regular },
              ]}>
              {item.label}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.text,
                { flex: 1, textAlign: 'right', fontSize: size(13), fontFamily: Fonts.semibold },
              ]}>
              {item.value}
            </Text>
          </View>
        ))}
      </View>

      {review.favorite ? (
        <View style={[styles.favorite, { padding: size(12), borderRadius: size(10), gap: size(2) }]}>
          <Text style={[styles.soft, { fontSize: size(11), fontFamily: Fonts.medium }]}>
            FAVORITO DO ANO
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.text, { fontSize: size(17), fontFamily: Fonts.title }]}>
            {review.favorite.title}
          </Text>
          <View style={[styles.row, { gap: size(2) }]}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Ionicons
                key={n}
                name={n <= review.favorite!.rating ? 'star' : 'star-outline'}
                size={size(13)}
                color={C.accent}
              />
            ))}
          </View>
        </View>
      ) : null}

      <Text style={[styles.soft, styles.footer, { fontSize: size(10) }]}>
        Registrado no Lido
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.background, overflow: 'hidden' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontFamily: Fonts.title, color: C.text },
  year: { fontFamily: Fonts.title, color: C.accent },
  row: { flexDirection: 'row' },
  big: { fontFamily: Fonts.title, color: C.accent },
  text: { color: C.text },
  soft: { color: C.soft },
  stats: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line },
  stat: { flex: 1 },
  cover: { backgroundColor: C.coverBack, overflow: 'hidden' },
  favorite: { backgroundColor: 'rgba(0,0,0,0.16)' },
  footer: { marginTop: 'auto', fontFamily: Fonts.regular },
});
