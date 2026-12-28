/** iOS: Swift code that plays the exported AHAP file with Core Haptics. */
import {fileName, pascalCase} from './names.js';

export const toSwift = ({name}) => `import CoreHaptics

final class HapticPlayer {
    private var engine: CHHapticEngine?

    /// Add ${fileName(name)}.ahap to the app target.
    func play${pascalCase(name)}() {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics,
              let url = Bundle.main.url(forResource: "${fileName(name)}", withExtension: "ahap")
        else { return }
        do {
            if engine == nil { engine = try CHHapticEngine() }
            try engine?.start()
            try engine?.playPattern(from: url)
        } catch {
            print("Haptic not played: \\(error)")
        }
    }
}
`;
