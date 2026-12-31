/* Apply TaskFlow colors and splash settings to the freshly generated Android project. */
const fs = require('node:fs');
const path = require('node:path');

const res = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', 'values');

const styles = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
        <item name="android:windowBackground">@color/taskflow_bg</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/taskflow_bg</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
    </style>

    <!-- No full-screen splash drawable here: Android 12+ draws the launcher icon on the
         background color. Keeping a big splash image as the window background made it
         show up again behind native dialogs (for example the sort drop-down). -->
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/taskflow_bg</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowBackground">@color/taskflow_bg</item>
    </style>
</resources>
`;

const colors = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="taskflow_bg">#f3f4ee</color>
    <color name="colorPrimary">#f3f4ee</color>
    <color name="colorPrimaryDark">#f3f4ee</color>
    <color name="colorAccent">#111110</color>
</resources>
`;

if (!fs.existsSync(res)) throw new Error('Android project is missing. Run "npx cap add android" first.');
fs.writeFileSync(path.join(res, 'styles.xml'), styles);
fs.writeFileSync(path.join(res, 'colors.xml'), colors);
console.log('Applied TaskFlow Android theme, colors and splash settings.');
