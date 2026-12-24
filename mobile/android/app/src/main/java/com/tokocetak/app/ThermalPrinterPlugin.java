package com.tokocetak.app;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.app.PendingIntent;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

@CapacitorPlugin(
    name = "ThermalPrinter",
    permissions = {
        @Permission(
            alias = "bluetooth",
            strings = { Manifest.permission.BLUETOOTH_CONNECT }
        )
    }
)
public class ThermalPrinterPlugin extends Plugin {

    private static final UUID SPP_UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private static final String USB_PERMISSION_ACTION = "com.tokocetak.app.USB_PERMISSION";
    private static final AtomicInteger USB_REQUEST_CODE = new AtomicInteger(4200);

    private Runnable pendingBluetoothAction;

    private Context ctx() {
        return getContext();
    }

    private boolean ensureBluetoothPermission(PluginCall call, Runnable action) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            PermissionState state = getPermissionState("bluetooth");
            if (state != PermissionState.GRANTED) {
                pendingBluetoothAction = action;
                requestPermissionForAlias("bluetooth", call, "bluetoothPermissionCallback");
                return false;
            }
        }
        return true;
    }

    @PermissionCallback
    private void bluetoothPermissionCallback(PluginCall call) {
        Runnable action = pendingBluetoothAction;
        pendingBluetoothAction = null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                && getPermissionState("bluetooth") != PermissionState.GRANTED) {
            call.reject("Izin Bluetooth diperlukan untuk mengakses printer.");
            return;
        }
        if (action != null) action.run();
    }

    private BluetoothAdapter bluetoothAdapter() {
        BluetoothManager manager = (BluetoothManager) ctx().getSystemService(Context.BLUETOOTH_SERVICE);
        return manager != null ? manager.getAdapter() : null;
    }

    @SuppressWarnings("MissingPermission")
    @PluginMethod
    public void listBluetoothDevices(PluginCall call) {
        if (!ensureBluetoothPermission(call, () -> doListBluetoothDevices(call))) return;
        doListBluetoothDevices(call);
    }

    @SuppressWarnings("MissingPermission")
    private void doListBluetoothDevices(PluginCall call) {
        BluetoothAdapter adapter = bluetoothAdapter();
        if (adapter == null) {
            call.reject("Perangkat ini tidak mendukung Bluetooth.");
            return;
        }
        try {
            JSONArray devices = new JSONArray();
            for (BluetoothDevice device : adapter.getBondedDevices()) {
                JSONObject item = new JSONObject();
                String name;
                try {
                    name = device.getName();
                } catch (SecurityException e) {
                    name = null;
                }
                item.put("name", (name != null && !name.isEmpty()) ? name : "Printer Bluetooth");
                item.put("address", device.getAddress());
                devices.put(item);
            }
            JSObject ret = new JSObject();
            ret.put("devices", devices);
            ret.put("enabled", adapter.isEnabled());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Gagal membaca daftar printer Bluetooth: " + e.getMessage());
        }
    }

    @PluginMethod
    public void printBluetooth(PluginCall call) {
        String address = call.getString("address", "");
        String data = call.getString("data", "");
        if (address == null || address.trim().isEmpty()) {
            call.reject("Alamat printer Bluetooth belum dipilih.");
            return;
        }
        if (data == null || data.isEmpty()) {
            call.reject("Data struk kosong.");
            return;
        }
        if (!ensureBluetoothPermission(call, () -> doPrintBluetooth(call, address.trim(), data))) return;
        doPrintBluetooth(call, address.trim(), data);
    }

    @SuppressWarnings("MissingPermission")
    private void doPrintBluetooth(PluginCall call, String address, String data) {
        BluetoothAdapter adapter = bluetoothAdapter();
        if (adapter == null) {
            call.reject("Perangkat ini tidak mendukung Bluetooth.");
            return;
        }
        final byte[] payload;
        try {
            payload = android.util.Base64.decode(data, android.util.Base64.DEFAULT);
        } catch (Exception e) {
            call.reject("Data struk tidak valid.");
            return;
        }
        new Thread(() -> {
            BluetoothSocket socket = null;
            try {
                BluetoothDevice device = adapter.getRemoteDevice(address);
                try {
                    if (adapter.isDiscovering()) adapter.cancelDiscovery();
                } catch (SecurityException ignored) { }
                socket = device.createRfcommSocketToServiceRecord(SPP_UUID);
                socket.connect();
                OutputStream out = socket.getOutputStream();
                int offset = 0;
                int chunk = 1024;
                while (offset < payload.length) {
                    int len = Math.min(chunk, payload.length - offset);
                    out.write(payload, offset, len);
                    out.flush();
                    offset += len;
                    try {
                        Thread.sleep(15);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
                resolveAsync(call, "Struk terkirim ke printer Bluetooth.");
            } catch (Exception e) {
                rejectAsync(call, "Gagal mencetak Bluetooth: " + safeMessage(e));
            } finally {
                if (socket != null) {
                    try {
                        socket.close();
                    } catch (Exception ignored) { }
                }
            }
        }, "TokoCetak-BT-Print").start();
    }

    @PluginMethod
    public void listUsbDevices(PluginCall call) {
        try {
            UsbManager manager = (UsbManager) ctx().getSystemService(Context.USB_SERVICE);
            if (manager == null) {
                call.reject("Perangkat ini tidak mendukung USB Host.");
                return;
            }
            JSONArray devices = new JSONArray();
            for (UsbDevice device : manager.getDeviceList().values()) {
                JSONObject item = new JSONObject();
                item.put("deviceId", String.valueOf(device.getDeviceId()));
                item.put("name", usbDeviceName(device));
                item.put("vendorId", device.getVendorId());
                item.put("productId", device.getProductId());
                devices.put(item);
            }
            JSObject ret = new JSObject();
            ret.put("devices", devices);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Gagal membaca daftar printer USB: " + e.getMessage());
        }
    }

    private String usbDeviceName(UsbDevice device) {
        String product = null;
        String manufacturer = null;
        try {
            product = device.getProductName();
        } catch (Exception ignored) { }
        try {
            manufacturer = device.getManufacturerName();
        } catch (Exception ignored) { }
        if (product != null && !product.trim().isEmpty()) {
            if (manufacturer != null && !manufacturer.trim().isEmpty()
                    && !product.toLowerCase().contains(manufacturer.toLowerCase())) {
                return manufacturer + " " + product;
            }
            return product;
        }
        return "Printer USB (" + device.getVendorId() + ":" + device.getProductId() + ")";
    }

    private UsbDevice findUsbDevice(UsbManager manager, int deviceId) {
        for (UsbDevice device : manager.getDeviceList().values()) {
            if (device.getDeviceId() == deviceId) return device;
        }
        return null;
    }

    @PluginMethod
    public void printUsb(PluginCall call) {
        String deviceIdRaw = call.getString("deviceId", "");
        String data = call.getString("data", "");
        if (deviceIdRaw == null || deviceIdRaw.trim().isEmpty()) {
            call.reject("Printer USB belum dipilih.");
            return;
        }
        if (data == null || data.isEmpty()) {
            call.reject("Data struk kosong.");
            return;
        }
        final byte[] payload;
        try {
            payload = android.util.Base64.decode(data, android.util.Base64.DEFAULT);
        } catch (Exception e) {
            call.reject("Data struk tidak valid.");
            return;
        }
        UsbManager manager = (UsbManager) ctx().getSystemService(Context.USB_SERVICE);
        if (manager == null) {
            call.reject("Perangkat ini tidak mendukung USB Host.");
            return;
        }
        final int deviceId;
        try {
            deviceId = Integer.parseInt(deviceIdRaw.trim());
        } catch (NumberFormatException e) {
            call.reject("ID printer USB tidak valid.");
            return;
        }
        UsbDevice device = findUsbDevice(manager, deviceId);
        if (device == null) {
            call.reject("Printer USB tidak ditemukan. Cabut lalu sambungkan kembali.");
            return;
        }
        if (manager.hasPermission(device)) {
            doPrintUsb(manager, device, payload, call);
            return;
        }
        requestUsbPermission(manager, device, payload, call);
    }

    private void requestUsbPermission(UsbManager manager, UsbDevice device, byte[] payload, PluginCall call) {
        try {
            int requestCode = USB_REQUEST_CODE.incrementAndGet();
            Intent intent = new Intent(USB_PERMISSION_ACTION);
            intent.setPackage(ctx().getPackageName());
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                flags |= PendingIntent.FLAG_MUTABLE;
            }
            PendingIntent pi = PendingIntent.getBroadcast(ctx(), requestCode, intent, flags);

            BroadcastReceiver receiver = new BroadcastReceiver() {
                @Override
                public void onReceive(Context context, Intent received) {
                    try {
                        context.unregisterReceiver(this);
                    } catch (Exception ignored) { }
                    if (!USB_PERMISSION_ACTION.equals(received.getAction())) return;
                    UsbDevice authorized = null;
                    try {
                        authorized = received.getParcelableExtra(UsbManager.EXTRA_DEVICE);
                    } catch (Exception ignored) { }
                    boolean granted = received.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false);
                    if (granted && authorized != null && authorized.getDeviceId() == device.getDeviceId()) {
                        doPrintUsb(manager, authorized, payload, call);
                    } else {
                        rejectAsync(call, "Izin akses printer USB ditolak.");
                    }
                }
            };
            ContextCompat.registerReceiver(
                ctx(),
                receiver,
                new IntentFilter(USB_PERMISSION_ACTION),
                ContextCompat.RECEIVER_NOT_EXPORTED
            );
            manager.requestPermission(device, pi);
        } catch (Exception e) {
            call.reject("Gagal meminta izin printer USB: " + e.getMessage());
        }
    }

    private void doPrintUsb(UsbManager manager, UsbDevice device, byte[] payload, PluginCall call) {
        new Thread(() -> {
            UsbDeviceConnection connection = null;
            UsbInterface selectedInterface = null;
            UsbEndpoint outEndpoint = null;
            try {
                UsbInterface fallbackInterface = null;
                UsbEndpoint fallbackEndpoint = null;
                for (int i = 0; i < device.getInterfaceCount(); i++) {
                    UsbInterface intf = device.getInterface(i);
                    UsbEndpoint bulkOut = null;
                    for (int j = 0; j < intf.getEndpointCount(); j++) {
                        UsbEndpoint ep = intf.getEndpoint(j);
                        if (ep.getDirection() == UsbConstants.USB_DIR_OUT
                                && ep.getType() == UsbConstants.USB_ENDPOINT_XFER_BULK) {
                            bulkOut = ep;
                            break;
                        }
                    }
                    if (bulkOut == null) continue;
                    if (intf.getInterfaceClass() == UsbConstants.USB_CLASS_PRINTER) {
                        selectedInterface = intf;
                        outEndpoint = bulkOut;
                        break;
                    }
                    if (fallbackEndpoint == null) {
                        fallbackInterface = intf;
                        fallbackEndpoint = bulkOut;
                    }
                }
                if (outEndpoint == null) {
                    selectedInterface = fallbackInterface;
                    outEndpoint = fallbackEndpoint;
                }
                if (selectedInterface == null || outEndpoint == null) {
                    rejectAsync(call, "Printer USB tidak memiliki endpoint cetak (bulk OUT).");
                    return;
                }
                connection = manager.openDevice(device);
                if (connection == null) {
                    rejectAsync(call, "Tidak dapat membuka koneksi printer USB.");
                    return;
                }
                if (!connection.claimInterface(selectedInterface, true)) {
                    rejectAsync(call, "Gagal mengambil alih antarmuka printer USB.");
                    return;
                }
                int offset = 0;
                int chunk = 4096;
                while (offset < payload.length) {
                    int len = Math.min(chunk, payload.length - offset);
                    int sent = connection.bulkTransfer(outEndpoint, payload, offset, len, 5000);
                    if (sent < 0) {
                        rejectAsync(call, "Gagal mengirim data ke printer USB.");
                        return;
                    }
                    if (sent == 0) {
                        rejectAsync(call, "Printer USB tidak merespons (transfer 0 byte).");
                        return;
                    }
                    offset += sent;
                }
                resolveAsync(call, "Struk terkirim ke printer USB.");
            } catch (Exception e) {
                rejectAsync(call, "Gagal mencetak USB: " + safeMessage(e));
            } finally {
                if (connection != null) {
                    if (selectedInterface != null) {
                        try {
                            connection.releaseInterface(selectedInterface);
                        } catch (Exception ignored) { }
                    }
                    try {
                        connection.close();
                    } catch (Exception ignored) { }
                }
            }
        }, "TokoCetak-USB-Print").start();
    }

    private String safeMessage(Exception e) {
        String msg = e.getMessage();
        if (msg == null || msg.trim().isEmpty()) return e.getClass().getSimpleName();
        return msg;
    }

    private void resolveAsync(PluginCall call, String message) {
        try {
            JSObject ret = new JSObject();
            ret.put("ok", true);
            ret.put("message", message);
            getActivity().runOnUiThread(() -> call.resolve(ret));
        } catch (Exception e) {
            JSObject fallback = new JSObject();
            fallback.put("ok", true);
            fallback.put("message", message);
            call.resolve(fallback);
        }
    }

    private void rejectAsync(PluginCall call, String message) {
        try {
            getActivity().runOnUiThread(() -> call.reject(message));
        } catch (Exception e) {
            call.reject(message);
        }
    }
}
