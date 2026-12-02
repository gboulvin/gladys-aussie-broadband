# Aussie Broadband

Aussie Broadband-Internet: Datenverbrauch und Kontingent

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Aussie Broadband** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie Ihren **My-Aussie**-Benutzernamen und das Passwort ein (die von my.aussiebroadband.com.au), dann speichern. Mit **Verbindung testen** prüfen Sie die Anmeldung. Das Aktualisierungsintervall beträgt standardmäßig 15 Minuten. Ihr Passwort bleibt in Gladys und wird nur an Aussie Broadband gesendet. Der Dienst gibt es nur in Australien.

## Nutzung

Öffnen Sie den Tab **Entdeckung**: Jeder Breitbanddienst Ihres Kontos (NBN, Glasfaser...) wird als Gerät angeboten. Fügen Sie ihn hinzu, um die Sensoren zu erhalten: genutzte, heruntergeladene, hochgeladene und verbleibende Daten, genutztes Kontingent (%) und Tage bis zum Reset. Mobil- und Festnetzleitungen werden nicht unterstützt. Der Verbrauch stammt vom My-Aussie-Portal und ist nicht in Echtzeit. Unbegrenzte Tarife haben kein Restkontingent.

## Szenen und Dashboards

- **Auslöser** _Datenkontingent-Schwelle erreicht_: wird ausgelöst, wenn ein Dienst 80, 90 oder 100 % seines Kontingents überschreitet (Filter nach Dienst und Schwelle; Variablen: Schwelle, genutzte Prozent, verbleibende GB).
- **Auslöser** _Neuer Verbrauchszeitraum_: wird ausgelöst, wenn der Zähler für einen neuen Zeitraum zurückgesetzt wird.
- **Aktion** _Datenverbrauch aktualisieren_: liest den Verbrauch sofort und liefert genutzte GB, verbleibende GB und genutzte Prozent.
- **Widget** _Datenverbrauch_: Kontingentanzeige, genutzte und verbleibende Daten, Tage bis zum Reset und Aktualisieren-Button. Den Dienst wählen Sie in den Widget-Einstellungen.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-aussie-broadband/issues).
