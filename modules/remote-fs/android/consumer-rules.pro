# Rules for the SMB (jcifs-ng) and FTP (Commons Net) libraries. They are applied to the
# app's release build (R8) because the module lists them as "consumer" rules.

# slf4j looks for a logging backend that isn't on Android and falls back to doing
# nothing when it is missing; R8 only has to stop complaining about it.
-dontwarn org.slf4j.**
-dontwarn org.slf4j.impl.StaticLoggerBinder

# jcifs-ng builds many of its pieces by name (configuration, protocol and auth classes).
-keep class jcifs.** { *; }
-dontwarn jcifs.**

# ...and its crypto comes from BouncyCastle.
-keep class org.bouncycastle.** { *; }
-dontwarn org.bouncycastle.**

# Commons Net picks the parser for a server's file listings by class name.
-keep class org.apache.commons.net.** { *; }
-dontwarn org.apache.commons.net.**

# Parts of the Java platform these libraries can use but Android doesn't have.
-dontwarn javax.servlet.**
-dontwarn javax.naming.**
-dontwarn org.ietf.jgss.**
-dontwarn javax.security.auth.kerberos.**
-dontwarn java.beans.**

# The module itself (settings records, the auto upload worker...) is built by name by Expo and by WorkManager.
-keep class expo.modules.remotefs.** { *; }
-keep class * extends androidx.work.ListenableWorker {
  public <init>(android.content.Context, androidx.work.WorkerParameters);
}
