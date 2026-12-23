import { useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  Alert,
  PixelRatio,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoalProgressCard } from '@/components/goal-card';
import { RevealScrollView } from '@/components/reveal';
import { Button, Text } from '@/components/ui';
import { REVIEW_ASPECT, YearReviewCard } from '@/components/year-review-card';
import { useDbQuery } from '@/db/use-db-query';
import { getYearReview } from '@/db/year-review';
import { shareImage } from '@/lib/share-file';
import { Spacing } from '@/theme';

/** Tamanho final da imagem em pixels: 1080 × 1920, o padrão dos stories. */
const IMAGE_WIDTH = 1080;

/** Resumo do ano escolhido em Estatísticas, pronto para virar imagem. */
export default function YearReviewScreen() {
  const { ano } = useLocalSearchParams<{ ano?: string }>();
  const year = Number(ano) || new Date().getFullYear();
  const review = useDbQuery((db) => getYearReview(db, year));
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.min(screenWidth - Spacing.md * 2, 400);
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);

  const share = async () => {
    setBusy(true);
    try {
      // captureRef mede em pontos; dividir pela densidade da tela dá 1080 px de verdade.
      const ratio = PixelRatio.get();
      const uri = await captureRef(cardRef, {
        format: 'png',
        result: 'tmpfile',
        width: IMAGE_WIDTH / ratio,
        height: (IMAGE_WIDTH * REVIEW_ASPECT) / ratio,
      });
      await shareImage(uri);
    } catch {
      Alert.alert('Não foi possível gerar a imagem', 'Tente de novo em instantes.');
    } finally {
      setBusy(false);
    }
  };

  if (review.booksRead === 0 && review.daysRead === 0) {
    return (
      <View style={[styles.content, styles.empty]}>
        <Text color="textSecondary">
          {`Nenhuma leitura registrada em ${year}. O resumo aparece depois do primeiro livro ou sessão.`}
        </Text>
      </View>
    );
  }

  return (
    <RevealScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}>
      <YearReviewCard ref={cardRef} review={review} width={width} />
      <Button
        label="Compartilhar imagem"
        icon="share-outline"
        disabled={busy}
        onPress={share}
        style={{ width }}
      />
      <Text variant="caption" color="textSecondary" style={{ width }}>
        A imagem sai em 1080 × 1920, o tamanho dos stories. Capas que ainda não carregaram ficam
        de fora; espere elas aparecerem antes de compartilhar.
      </Text>
      {review.goals.length > 0 ? (
        <View style={[styles.goals, { width }]}>
          <Text variant="heading" accessibilityRole="header">
            {`Suas metas em ${year}`}
          </Text>
          {review.goals.map((goal) => (
            <GoalProgressCard key={goal.id} goal={goal} />
          ))}
        </View>
      ) : null}
    </RevealScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md, alignItems: 'center' },
  goals: { gap: Spacing.md },
  empty: { flex: 1, justifyContent: 'center' },
});
