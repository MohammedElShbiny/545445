package com.herosugar.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch

// Calming Mint & Warm Neutral Palette
private val NeutralSlate = Color(0xFFF1F5F9)
private val HeroMintGreen = Color(0xFF10B981)
private val CheckWhite = Color(0xFFFFFFFF)
private val PulseAuraColor = Color(0xFF6EE7B7).copy(alpha = 0.28f)
private val CoreCalmColor = Color(0xFF059669)

/**
 * 1. Celebratory Dose/Log Check-In Button ("The Dopamine Bloom")
 * Peak-End Rule & Variable Reward: Celebrates medication and log check-ins with tactile spring physics.
 * Performance: GPU-only layer scale and alpha transformations, 60fps safe for older chipsets.
 */
@Composable
fun DopamineCheckInButton(
    isCompleted: Boolean,
    onToggle: (Boolean) -> Unit,
    modifier: Modifier = Modifier
) {
    val scope = rememberCoroutineScope()
    
    val scale = remember { Animatable(1f) }
    val checkmarkAlpha = remember { Animatable(if (isCompleted) 1f else 0f) }
    val checkmarkScale = remember { Animatable(if (isCompleted) 1f else 0.4f) }

    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .size(56.dp)
            .graphicsLayer {
                scaleX = scale.value
                scaleY = scale.value
            }
            .clip(CircleShape)
            .background(if (isCompleted) HeroMintGreen else NeutralSlate)
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null
            ) {
                val nextState = !isCompleted
                onToggle(nextState)
                
                scope.launch {
                    // Tactile anticipatory dip -> energetic spring overshoot
                    scale.animateTo(0.82f, animationSpec = tween(durationMillis = 80))
                    scale.animateTo(
                        1.08f, 
                        animationSpec = spring(
                            dampingRatio = Spring.DampingRatioMediumBouncy,
                            stiffness = Spring.StiffnessLow
                        )
                    )
                    scale.animateTo(1.0f, animationSpec = tween(100))
                }
                
                scope.launch {
                    if (nextState) {
                        checkmarkAlpha.snapTo(0f)
                        checkmarkScale.snapTo(0.3f)
                        checkmarkAlpha.animateTo(1f, tween(180, easing = FastOutSlowInEasing))
                        checkmarkScale.animateTo(
                            1f, 
                            spring(dampingRatio = Spring.DampingRatioLowBouncy, stiffness = Spring.StiffnessMedium)
                        )
                    } else {
                        checkmarkAlpha.animateTo(0f, tween(100))
                    }
                }
            }
    ) {
        Icon(
            imageVector = Icons.Rounded.Check,
            contentDescription = "Log Confirmed",
            tint = CheckWhite,
            modifier = Modifier
                .size(30.dp)
                .graphicsLayer {
                    alpha = checkmarkAlpha.value
                    scaleX = checkmarkScale.value
                    scaleY = checkmarkScale.value
                }
        )
    }
}

/**
 * 2. Entrainment Breathing Ring ("The Calming Vagus Pulse")
 * Entrainment Theory: 5.5-second natural respiration cycle to reduce stress during glucose distress.
 * Performance: Hardware-accelerated alpha blending without expensive Canvas path filters.
 */
@Composable
fun EntrainmentPulseRing(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit
) {
    val infiniteTransition = rememberInfiniteTransition(label = "respirationTransition")
    
    val pulseScale by infiniteTransition.animateFloat(
        initialValue = 1.0f,
        targetValue = 1.35f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 2750, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulseScale"
    )

    val pulseAlpha by infiniteTransition.animateFloat(
        initialValue = 0.45f,
        targetValue = 0.10f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 2750, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulseAlpha"
    )

    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier.size(140.dp)
    ) {
        // Outer aura halo - GPU scale + alpha only
        Box(
            modifier = Modifier
                .size(100.dp)
                .graphicsLayer {
                    scaleX = pulseScale
                    scaleY = pulseScale
                    alpha = pulseAlpha
                }
                .clip(CircleShape)
                .background(PulseAuraColor)
        )

        // Center Content Anchor
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .size(76.dp)
                .clip(CircleShape)
                .background(CoreCalmColor)
        ) {
            content()
        }
    }
}

/**
 * 3. Tactile Card Selection ("Soft Peach Inset Press")
 * Biophilic Cushion: Natural elastomeric button depression with immediate 0-latency physical response.
 * Performance: Single float state transition, zero layout tree invalidation.
 */
@Composable
fun BiophilicHapticCard(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit
) {
    var isPressed by remember { mutableStateOf(false) }

    val animatedScale by animateFloatAsState(
        targetValue = if (isPressed) 0.95f else 1.0f,
        animationSpec = spring(dampingRatio = 0.7f, stiffness = 400f),
        label = "cardScale"
    )

    Box(
        modifier = modifier
            .graphicsLayer {
                scaleX = animatedScale
                scaleY = animatedScale
            }
            .pointerInput(Unit) {
                detectTapGestures(
                    onPress = {
                        isPressed = true
                        tryAwaitRelease()
                        isPressed = false
                    },
                    onTap = {
                        onClick()
                    }
                )
            }
    ) {
        content()
    }
}
