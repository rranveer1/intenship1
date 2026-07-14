import os

FILE_NAME = "members.txt"

def add_member():
    member_id = input("Enter Member ID: ")
    name = input("Enter Name: ")
    age = input("Enter Age: ")
    plan = input("Enter Membership Plan (Monthly/Quarterly/Yearly): ")

    with open(FILE_NAME, "a") as file:
        file.write(f"{member_id},{name},{age},{plan}\n")

    print("Member added successfully!")

def view_members():
    if not os.path.exists(FILE_NAME):
        print("No members found.")
        return

    with open(FILE_NAME, "r") as file:
        members = file.readlines()

    print("\n--- Member List ---")
    for member in members:
        data = member.strip().split(",")
        print(f"ID: {data[0]}, Name: {data[1]}, Age: {data[2]}, Plan: {data[3]}")

def search_member():
    member_id = input("Enter Member ID to search: ")

    with open(FILE_NAME, "r") as file:
        found = False
        for line in file:
            data = line.strip().split(",")
            if data[0] == member_id:
                print("\nMember Found:")
                print(f"ID: {data[0]}")
                print(f"Name: {data[1]}")
                print(f"Age: {data[2]}")
                print(f"Plan: {data[3]}")
                found = True
                break

        if not found:
            print("Member not found.")

def update_member():
    member_id = input("Enter Member ID to update: ")

    updated_lines = []
    found = False

    with open(FILE_NAME, "r") as file:
        for line in file:
            data = line.strip().split(",")

            if data[0] == member_id:
                new_plan = input("Enter New Membership Plan: ")
                data[3] = new_plan
                found = True

            updated_lines.append(",".join(data) + "\n")

    with open(FILE_NAME, "w") as file:
        file.writelines(updated_lines)

    if found:
        print("Membership updated successfully!")
    else:
        print("Member not found.")

def delete_member():
    member_id = input("Enter Member ID to delete: ")

    updated_lines = []
    found = False

    with open(FILE_NAME, "r") as file:
        for line in file:
            data = line.strip().split(",")

            if data[0] != member_id:
                updated_lines.append(line)
            else:
                found = True

    with open(FILE_NAME, "w") as file:
        file.writelines(updated_lines)

    if found:
        print("Member deleted successfully!")
    else:
        print("Member not found.")

def menu():
    while True:
        print("\n===== GYM MEMBERSHIP MANAGEMENT SYSTEM =====")
        print("1. Add Member")
        print("2. View Members")
        print("3. Search Member")
        print("4. Update Membership")
        print("5. Delete Member")
        print("6. Exit")

        choice = input("Enter your choice: ")

        if choice == "1":
            add_member()
        elif choice == "2":
            view_members()
        elif choice == "3":
            search_member()
        elif choice == "4":
            update_member()
        elif choice == "5":
            delete_member()
        elif choice == "6":
            print("Thank you!")
            break
        else:
            print("Invalid choice!")

menu()