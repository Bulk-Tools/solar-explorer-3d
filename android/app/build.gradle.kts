import org.gradle.api.tasks.Exec
import java.io.File

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val webEngineDir = rootProject.layout.projectDirectory.dir("web-engine").asFile
val npmInstallWebEngine = tasks.register<Exec>("npmInstallWebEngine") {
    group = "web"
    description = "Install pinned TypeScript and Three.js dependencies."
    workingDir(webEngineDir)
    commandLine("npm", "install", "--no-audit", "--no-fund")
    inputs.file(File(webEngineDir, "package.json"))
    outputs.dir(File(webEngineDir, "node_modules"))
}

val buildWebEngine = tasks.register<Exec>("buildWebEngine") {
    group = "web"
    description = "Type-check and bundle the offline Three.js application."
    dependsOn(npmInstallWebEngine)
    workingDir(webEngineDir)
    commandLine("npm", "run", "build")
    inputs.dir(File(webEngineDir, "src"))
    inputs.dir(File(webEngineDir, "public"))
    inputs.file(File(webEngineDir, "index.html"))
    inputs.file(File(webEngineDir, "tsconfig.json"))
    inputs.file(File(webEngineDir, "vite.config.ts"))
    outputs.dir(layout.projectDirectory.dir("src/main/assets/web"))
}

tasks.named("preBuild").configure {
    dependsOn(buildWebEngine)
}

android {
    namespace = "com.solar.explorer3d"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.solar.explorer3d"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables.useSupportLibrary = true
    }

    buildTypes {
        debug {
            applicationIdSuffix = ""
            versionNameSuffix = "-debug"
        }
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    testOptions {
        animationsDisabled = true
    }

    androidResources {
        noCompress += listOf("glb", "gltf", "ktx2")
    }

    buildFeatures {
        buildConfig = true
    }
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.10.0")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")

    testImplementation("junit:junit:4.13.2")

    androidTestImplementation("androidx.test:runner:1.6.2")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    androidTestImplementation("androidx.test:core-ktx:1.6.1")
}
