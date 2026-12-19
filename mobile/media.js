import * as Picker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform, Share } from "react-native";
import { absolute } from "./api";

export async function pick(camera = false, multiple = false) {
  if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
    throw Error("Allow camera access in Settings to take a photo.");
  const result = await (
    camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync
  )({
    mediaTypes: ["images"],
    allowsMultipleSelection: multiple,
    selectionLimit: 20,
    quality: 0.95,
  });
  return result.assets || [];
}
export async function jpeg(asset, actions = [], base64 = false) {
  const resize =
    asset.width > 2048 || asset.height > 2048
      ? [
          {
            resize:
              asset.width > asset.height ? { width: 2048 } : { height: 2048 },
          },
        ]
      : [];
  return manipulateAsync(
    absolute(asset.uri),
    [...actions, ...(actions.length ? [] : resize)],
    { format: SaveFormat.JPEG, compress: 0.91, base64 },
  );
}
export async function share(uri, video = false) {
  if (Platform.OS === "web") {
    window.open(uri, "_blank", "noopener");
    return;
  }
  if (!(await Sharing.isAvailableAsync())) return Share.share({ message: uri });
  const remote = /^https?:/.test(uri);
  const file = remote
    ? await File.downloadFileAsync(
        uri,
        new File(Paths.cache, "fine-" + Date.now() + (video ? ".mp4" : ".jpg")),
      )
    : null;
  try {
    await Sharing.shareAsync(file?.uri || uri);
  } finally {
    if (file?.exists) file.delete();
  }
}
