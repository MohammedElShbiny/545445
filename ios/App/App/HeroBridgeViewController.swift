import UIKit
import Capacitor

class HeroBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(AppleHealthKitPlugin())
    }
}
