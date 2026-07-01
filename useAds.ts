import { useEffect, useRef, useState } from 'react';
import { RewardedAd, RewardedAdEventType, InterstitialAd, AdEventType, BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

export function useRewardedAd(adId: string, onRewarded: () => void) {
  const ref = useRef<RewardedAd | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = () => {
    const ad = RewardedAd.createForAdRequest(adId);
    ref.current = ad;
    const u1 = ad.addAdEventListener(RewardedAdEventType.LOADED, () => setLoaded(true));
    const u2 = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, onRewarded);
    const u3 = ad.addAdEventListener(AdEventType.CLOSED, () => { setLoaded(false); setTimeout(load, 1000); });
    ad.load();
    return () => { u1(); u2(); u3(); };
  };

  useEffect(() => { const unsub = load(); return unsub; }, []);
  const show = () => { if (loaded && ref.current) ref.current.show(); };
  return { loaded, show };
}

export function useInterstitialAd(adId: string, onClosed?: () => void) {
  const ref = useRef<InterstitialAd | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = () => {
    const ad = InterstitialAd.createForAdRequest(adId);
    ref.current = ad;
    const u1 = ad.addAdEventListener(AdEventType.LOADED, () => setLoaded(true));
    const u2 = ad.addAdEventListener(AdEventType.CLOSED, () => { setLoaded(false); onClosed?.(); setTimeout(load, 1000); });
    ad.load();
    return () => { u1(); u2(); };
  };

  useEffect(() => { const unsub = load(); return unsub; }, []);
  const show = () => { if (loaded && ref.current) ref.current.show(); };
  return { loaded, show };
}

export { BannerAd, BannerAdSize };
