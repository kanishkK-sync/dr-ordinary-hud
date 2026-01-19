/**
 * 1 Euro Filter
 * A low-pass filter with adaptive cutoff frequency.
 * Stabilizes signals when slow, reacts quickly when fast.
 */

class LowPassFilter {
    constructor(alpha, initval = 0) {
        this.y = this.s = initval
        this.setAlpha(alpha)
        this.initialized = false
    }

    setAlpha(alpha) {
        if (alpha <= 0 || alpha > 1.0) throw new Error("alpha should be in (0.0., 1.0]")
        this.alpha = alpha
    }

    filter(value) {
        let result
        if (this.initialized) {
            result = this.alpha * value + (1.0 - this.alpha) * this.s
        } else {
            result = value
            this.initialized = true
        }
        this.y = value
        this.s = result
        return result
    }

    filterWithAlpha(value, alpha) {
        this.setAlpha(alpha)
        return this.filter(value)
    }

    hasLastRawValue() {
        return this.initialized
    }

    lastRawValue() {
        return this.y
    }
}

export class OneEuroFilter {
    constructor(minCutoff = 1.0, beta = 0.0, dcutoff = 1.0) {
        this.minCutoff = minCutoff
        this.beta = beta
        this.dcutoff = dcutoff
        this.xFilter = new LowPassFilter(this.alpha(minCutoff))
        this.dxFilter = new LowPassFilter(this.alpha(dcutoff))
        this.lastTime = undefined
    }

    alpha(cutoff) {
        const te = 1.0 / 60.0 // assume 60fps roughly
        const tau = 1.0 / (2 * Math.PI * cutoff)
        return 1.0 / (1.0 + tau / te)
    }

    filter(value, timestamp = Date.now()) {
        // raw value filter
        if (this.lastTime !== undefined && timestamp !== this.lastTime) {
            // update te based on real timestamp if needed, but fixed 60fps is usually stable enough due to RAF
        }
        this.lastTime = timestamp

        const dx = this.initialized ? (value - this.xFilter.lastRawValue()) * 60 : 0 // * 60 to normalize velocity per second
        const edx = this.dxFilter.filterWithAlpha(dx, this.alpha(this.dcutoff))
        const cutoff = this.minCutoff + this.beta * Math.abs(edx)
        return this.xFilter.filterWithAlpha(value, this.alpha(cutoff))
    }

    get initialized() {
        return this.xFilter.initialized;
    }
}
