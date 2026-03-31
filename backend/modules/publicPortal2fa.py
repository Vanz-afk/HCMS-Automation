import win32com.client
import re
import sys
import time

# Connect to Outlook
def getVerificationCode(timeout):
    outlook = win32com.client.Dispatch("Outlook.Application")
    namespace = outlook.Application.GetNamespace("MAPI")

    for _ in range(timeout * 2):
        # Get Inbox (6 = Inbox folder constant)
        inbox = namespace.GetDefaultFolder(6)

        messages = inbox.Items
        messages.Sort("[ReceivedTime]", True)

        success = False
        for message in list(messages):
            if "Verification Code" in message.Subject:
                matches = re.findall(r"\d{6}", message.Body)
                if len(matches) == 2 and matches[0] == matches[1]:
                    message.delete()
                    print(matches[0])
                    success = True
            if success:
                break
        if success:
            break
        time.sleep(0.5)

try:
    getVerificationCode(int(sys.argv[1]))
except:
    getVerificationCode(20)