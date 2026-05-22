import { Composition } from 'remotion';
import {
  AntarcticaCountryWalkout,
  AustraliaCountryWalkout,
  BrazilCountryWalkout,
  FiftyFiftyWildcardWalkout,
  FranceCountryWalkout,
  JapanCountryWalkout,
  RegionRevealWildcardWalkout,
  SkipWildcardWalkout,
  SouthAfricaCountryWalkout,
  TimeFreezeWildcardWalkout,
  UsaCountryWalkout,
} from './FranceCountryWalkout.jsx';

const fps = 30;
const size = 1080;

const compositions = [
  ['FranceCountryWalkout', FranceCountryWalkout, 405],
  ['UsaCountryWalkout', UsaCountryWalkout, 405],
  ['JapanCountryWalkout', JapanCountryWalkout, 405],
  ['SouthAfricaCountryWalkout', SouthAfricaCountryWalkout, 405],
  ['BrazilCountryWalkout', BrazilCountryWalkout, 405],
  ['AustraliaCountryWalkout', AustraliaCountryWalkout, 405],
  ['AntarcticaCountryWalkout', AntarcticaCountryWalkout, 405],
  ['FiftyFiftyWildcardWalkout', FiftyFiftyWildcardWalkout, 405],
  ['RegionRevealWildcardWalkout', RegionRevealWildcardWalkout, 405],
  ['TimeFreezeWildcardWalkout', TimeFreezeWildcardWalkout, 405],
  ['SkipWildcardWalkout', SkipWildcardWalkout, 405],
];

export function RemotionRoot() {
  return (
    <>
      {compositions.map(([id, component, durationInFrames]) => (
        <Composition
          key={id}
          id={id}
          component={component}
          durationInFrames={durationInFrames}
          fps={fps}
          width={size}
          height={size}
        />
      ))}
    </>
  );
}
